import { useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  adjustStock,
  issueStock,
  listProducts,
  listWarehouses,
  receiveStock,
  transferStock,
} from "../api/endpoints";
import type { AdjustResult } from "../api/types";
import { useUser } from "../contexts/useUser";
import QueryState from "../components/QueryState";
import AvailableStock from "../components/AvailableStock";
import { queryKeys } from "../lib/queryKeys";
import { ADJUST_NO_CHANGE_MESSAGE } from "../lib/labels";
import {
  parseTransactionForm,
  type TransactionType,
  type TransactionVariables,
} from "../schemas/transactionSchema";
import { getErrorMessage, hasErrorCode } from "../api/errors";

interface TransactionLineForm {
  id: number;
  productId: string;
  quantity: string;
}

function NewTransactionPage() {
  const { currentUser } = useUser();
  const queryClient = useQueryClient();

  const [transactionType, setTransactionType] =
    useState<TransactionType>("receive");

  const [warehouseId, setWarehouseId] = useState("");
  const [fromWarehouseId, setFromWarehouseId] = useState("");
  const [toWarehouseId, setToWarehouseId] = useState("");

  const [lines, setLines] = useState<TransactionLineForm[]>([
    { id: 1, productId: "", quantity: "1" },
  ]);

  // error รายช่องจาก zod: key เป็น path เช่น 'warehouseId', 'lines.0.quantity'
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [createdDocNo, setCreatedDocNo] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const nextLineId = useRef(2);

  // ดึงรายการสินค้า
  const productsQuery = useQuery({
    queryKey: queryKeys.products.list(currentUser?.id ?? null, {
      page: 1,
      page_size: 100,
    }),
    queryFn: () => listProducts({ page: 1, page_size: 100 }),
    enabled: currentUser !== null,
  });

  // ดึงรายการคลังสินค้า
  const warehousesQuery = useQuery({
    queryKey: queryKeys.warehouses.list(currentUser?.id ?? null, {
      page: 1,
      page_size: 100,
    }),
    queryFn: () => listWarehouses({ page: 1, page_size: 100 }),
    enabled: currentUser !== null,
  });

  // บันทึกรายการรับหรือเบิกสินค้า
  const transactionMutation = useMutation<
    AdjustResult,
    Error,
    TransactionVariables
  >({
    mutationFn: (variables) => {
      if (variables.type === "receive") {
        return receiveStock(variables.data);
      }

      if (variables.type === "issue") {
        return issueStock(variables.data);
      }

      if (variables.type === "transfer") {
        return transferStock(variables.data);
      }

      return adjustStock(variables.data);
    },

    onSuccess: async (result) => {
      setFieldErrors({});
      setWarehouseId("");
      setLines([{ id: nextLineId.current++, productId: "", quantity: "1" }]);

      if ("id" in result) {
        // กรณีสร้างเอกสารสำเร็จ
        setCreatedDocNo(result.doc_no);
        setSuccessMessage("");

        await Promise.all([
          queryClient.invalidateQueries({
            queryKey: queryKeys.stockBalances.root,
          }),
          queryClient.invalidateQueries({
            queryKey: queryKeys.movements.root,
          }),
          queryClient.invalidateQueries({
            queryKey: queryKeys.lowStock.root,
          }),
        ]);
      } else {
        // กรณียอดสินค้าไม่เปลี่ยนแปลง: ใช้ข้อความของ frontend ไม่แสดง message จาก server
        setCreatedDocNo("");
        setSuccessMessage(ADJUST_NO_CHANGE_MESSAGE);
      }
    },

    // ยอดไม่พอ (อาจมีคนเบิกตัดหน้า): โหลดยอดคงเหลือใหม่ให้ผู้ใช้เห็นยอดล่าสุด
    // ไม่ล้างฟอร์ม เพื่อให้แก้จำนวนแล้วส่งใหม่ได้ทันที
    onError: async (error) => {
      if (hasErrorCode(error, "INSUFFICIENT_STOCK")) {
        await queryClient.invalidateQueries({
          queryKey: queryKeys.stockBalances.root,
        });
      }
    },
  });

  const activeProducts =
    productsQuery.data?.data.filter((product) => product.is_active) ?? [];

  const activeWarehouses =
    warehousesQuery.data?.data.filter((warehouse) => warehouse.is_active) ?? [];

  // ยอดคงเหลือแสดงเฉพาะรายการที่ตัดยอดจากคลัง (เบิก/โอน) และปรับยอด (ให้เทียบกับยอดในระบบ)
  const showStock = transactionType !== "receive";
  const checkShortage =
    transactionType === "issue" || transactionType === "transfer";
  const sourceWarehouseId =
    transactionType === "transfer" ? fromWarehouseId : warehouseId;

  // ล้าง error ของช่องที่ผู้ใช้กำลังแก้ (ช่องอื่นยังแสดงอยู่)
  function clearErrors(...keys: string[]) {
    setFieldErrors((previous) => {
      const next = { ...previous };
      for (const key of keys) delete next[key];
      return next;
    });
  }

  // ล้าง error ทั้งหมดของรายการสินค้า (ใช้เมื่อลบบรรทัด เพราะลำดับบรรทัดเลื่อน)
  function clearLineErrors() {
    setFieldErrors((previous) =>
      Object.fromEntries(
        Object.entries(previous).filter(([key]) => !key.startsWith("lines")),
      ),
    );
  }

  function updateLine(
    id: number,
    index: number,
    field: "productId" | "quantity",
    value: string,
  ) {
    setLines((currentLines) =>
      currentLines.map((line) =>
        line.id === id ? { ...line, [field]: value } : line,
      ),
    );
    setCreatedDocNo("");
    clearErrors(`lines.${index}.${field}`, "lines");
  }

  function addLine() {
    clearErrors("lines");
    setLines((currentLines) => [
      ...currentLines,
      {
        id: nextLineId.current++,
        productId: "",
        quantity: "1",
      },
    ]);
  }

  function removeLine(id: number) {
    setLines((currentLines) => currentLines.filter((line) => line.id !== id));
    clearLineErrors();
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCreatedDocNo("");

    // validate ด้วย zod: ผ่านแล้วได้ request ที่พร้อมส่ง ไม่ผ่านได้ error รายช่อง
    const result = parseTransactionForm({
      type: transactionType,
      warehouseId,
      fromWarehouseId,
      toWarehouseId,
      lines,
    });

    if (!result.success) {
      setFieldErrors(result.errors);
      return;
    }

    setFieldErrors({});
    transactionMutation.mutate(result.variables);
  }

  if (!currentUser) {
    return (
      <section className="products-page">
        <h2>ทำรายการเคลื่อนไหว</h2>
        <p role="status">กรุณาเลือกผู้ใช้งานจากเมนูด้านบน</p>
      </section>
    );
  }

  return (
    <section className="products-page transaction-page">
      <div className="products-page__header">
        <h2>ทำรายการเคลื่อนไหว</h2>
      </div>

      <QueryState
        isLoading={productsQuery.isPending || warehousesQuery.isPending}
        error={productsQuery.error ?? warehousesQuery.error}
        onRetry={() => {
          void productsQuery.refetch();
          void warehousesQuery.refetch();
        }}
      >
        {/* noValidate: ปิดการตรวจของเบราว์เซอร์ ให้ zod เป็นตัวตรวจและแสดงข้อความเอง */}
        <form className="transaction-form" onSubmit={handleSubmit} noValidate>
          <div className="transaction-form__field">
            <label htmlFor="transaction-type">ประเภทการทำรายการ</label>
            <select
              id="transaction-type"
              value={transactionType}
              disabled={transactionMutation.isPending}
              onChange={(event) => {
                setTransactionType(event.target.value as TransactionType);
                setCreatedDocNo("");
                setFieldErrors({});
              }}
            >
              <option value="receive">รับสินค้า (Receive)</option>
              <option value="issue">เบิกสินค้า (Issue)</option>
              <option value="transfer">โอนสินค้า (Transfer)</option>
              <option value="adjust">ปรับยอดสินค้า (Adjust)</option>
            </select>
          </div>

          {transactionType === "transfer" ? (
            <>
              <div className="transaction-form__field">
                <label htmlFor="from-warehouse">คลังต้นทาง</label>
                <select
                  id="from-warehouse"
                  value={fromWarehouseId}
                  aria-invalid={Boolean(fieldErrors.fromWarehouseId)}
                  aria-describedby={
                    fieldErrors.fromWarehouseId ? "from-warehouse-error" : undefined
                  }
                  disabled={transactionMutation.isPending}
                  onChange={(event) => {
                    const value = event.target.value;
                    setFromWarehouseId(value);

                    if (value === toWarehouseId) {
                      setToWarehouseId("");
                    }

                    clearErrors("fromWarehouseId", "toWarehouseId");
                    setCreatedDocNo("");
                  }}
                >
                  <option value="">เลือกคลังต้นทาง</option>
                  {activeWarehouses.map((warehouse) => (
                    <option key={warehouse.id} value={warehouse.id}>
                      {warehouse.code} - {warehouse.name}
                    </option>
                  ))}
                </select>
                {fieldErrors.fromWarehouseId && (
                  <p id="from-warehouse-error" className="field-error">
                    {fieldErrors.fromWarehouseId}
                  </p>
                )}
              </div>

              <div className="transaction-form__field">
                <label htmlFor="to-warehouse">คลังปลายทาง</label>
                <select
                  id="to-warehouse"
                  value={toWarehouseId}
                  aria-invalid={Boolean(fieldErrors.toWarehouseId)}
                  aria-describedby={
                    fieldErrors.toWarehouseId ? "to-warehouse-error" : undefined
                  }
                  disabled={transactionMutation.isPending}
                  onChange={(event) => {
                    setToWarehouseId(event.target.value);
                    clearErrors("toWarehouseId");
                    setCreatedDocNo("");
                  }}
                >
                  <option value="">เลือกคลังปลายทาง</option>
                  {activeWarehouses
                    .filter(
                      (warehouse) => String(warehouse.id) !== fromWarehouseId,
                    )
                    .map((warehouse) => (
                      <option key={warehouse.id} value={warehouse.id}>
                        {warehouse.code} - {warehouse.name}
                      </option>
                    ))}
                </select>
                {fieldErrors.toWarehouseId && (
                  <p id="to-warehouse-error" className="field-error">
                    {fieldErrors.toWarehouseId}
                  </p>
                )}
              </div>
            </>
          ) : (
            <div className="transaction-form__field">
              <label htmlFor="transaction-warehouse">คลังสินค้า</label>
              <select
                id="transaction-warehouse"
                value={warehouseId}
                aria-invalid={Boolean(fieldErrors.warehouseId)}
                aria-describedby={
                  fieldErrors.warehouseId ? "transaction-warehouse-error" : undefined
                }
                disabled={transactionMutation.isPending}
                onChange={(event) => {
                  setWarehouseId(event.target.value);
                  clearErrors("warehouseId");
                  setCreatedDocNo("");
                }}
              >
                <option value="">เลือกคลังสินค้า</option>
                {activeWarehouses.map((warehouse) => (
                  <option key={warehouse.id} value={warehouse.id}>
                    {warehouse.code} - {warehouse.name}
                  </option>
                ))}
              </select>
              {fieldErrors.warehouseId && (
                <p id="transaction-warehouse-error" className="field-error">
                  {fieldErrors.warehouseId}
                </p>
              )}
              {activeWarehouses.length === 0 && (
                <p>ไม่มีคลังสินค้าที่เปิดใช้งาน</p>
              )}
            </div>
          )}

          <div className="transaction-form__items">
            <h3>รายการสินค้า</h3>

            {lines.map((line, index) => {
              const stockHintId = `stock-${line.id}`;
              const hasStockHint =
                showStock && sourceWarehouseId !== "" && line.productId !== "";
              const productId = Number(line.productId);
              const unit =
                activeProducts.find((product) => product.id === productId)
                  ?.unit ?? "";
              const productError = fieldErrors[`lines.${index}.productId`];
              const quantityError = fieldErrors[`lines.${index}.quantity`];
              const productErrorId = `product-${line.id}-error`;
              const quantityErrorId = `quantity-${line.id}-error`;
              // ช่องจำนวนอธิบายได้ทั้งด้วยยอดคงเหลือและข้อความ error (คั่นด้วยช่องว่าง)
              const quantityDescribedBy =
                [
                  hasStockHint ? stockHintId : "",
                  quantityError ? quantityErrorId : "",
                ]
                  .filter(Boolean)
                  .join(" ") || undefined;

              return (
                <div className="transaction-form__line" key={line.id}>
                  <div className="transaction-form__field">
                    <label htmlFor={`product-${line.id}`}>
                      สินค้ารายการที่ {index + 1}
                    </label>
                    <select
                      id={`product-${line.id}`}
                      value={line.productId}
                      aria-invalid={Boolean(productError)}
                      aria-describedby={productError ? productErrorId : undefined}
                      disabled={transactionMutation.isPending}
                      onChange={(event) =>
                        updateLine(
                          line.id,
                          index,
                          "productId",
                          event.target.value,
                        )
                      }
                    >
                      <option value="">เลือกสินค้า</option>
                      {activeProducts.map((product) => (
                        <option key={product.id} value={product.id}>
                          {product.sku} - {product.name}
                        </option>
                      ))}
                    </select>
                    {productError && (
                      <p id={productErrorId} className="field-error">
                        {productError}
                      </p>
                    )}
                  </div>

                  <div className="transaction-form__field">
                    <label htmlFor={`quantity-${line.id}`}>
                      {transactionType === "adjust"
                        ? "จำนวนที่ตรวจนับได้จริง"
                        : "จำนวน"}
                    </label>
                    <input
                      id={`quantity-${line.id}`}
                      type="number"
                      min={transactionType === "adjust" ? "0" : "1"}
                      step="1"
                      value={line.quantity}
                      aria-invalid={Boolean(quantityError)}
                      aria-describedby={quantityDescribedBy}
                      disabled={transactionMutation.isPending}
                      onChange={(event) =>
                        updateLine(
                          line.id,
                          index,
                          "quantity",
                          event.target.value,
                        )
                      }
                    />
                    {quantityError && (
                      <p id={quantityErrorId} className="field-error">
                        {quantityError}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    className="transaction-form__remove"
                    disabled={transactionMutation.isPending || lines.length === 1}
                    onClick={() => removeLine(line.id)}
                  >
                    ลบรายการ
                  </button>

                  {hasStockHint && (
                    <AvailableStock
                      id={stockHintId}
                      productId={productId}
                      warehouseId={Number(sourceWarehouseId)}
                      label={
                        transactionType === "adjust"
                          ? "ยอดในระบบ"
                          : "คงเหลือในคลังต้นทาง"
                      }
                      unit={unit}
                      requestedTotal={
                        checkShortage
                          ? Number(line.quantity) || 0
                          : undefined
                      }
                    />
                  )}
                </div>
              );
            })}

            <button
              type="button"
              className="transaction-form__add"
              disabled={transactionMutation.isPending}
              onClick={addLine}
            >
              + เพิ่มสินค้า
            </button>
          </div>

          {/* error ระดับรายการทั้งชุด เช่น ไม่มีบรรทัดเลย หรือเกิน 100 บรรทัด */}
          {fieldErrors.lines && (
            <p className="form-error" role="alert">
              {fieldErrors.lines}
            </p>
          )}

          {Object.keys(fieldErrors).length > 0 && !fieldErrors.lines && (
            <p className="form-error" role="alert">
              กรุณาแก้ไขข้อมูลในช่องที่มีข้อความแจ้งเตือน
            </p>
          )}

          {transactionMutation.isError && (
            <p className="form-error" role="alert">
              {getErrorMessage(transactionMutation.error)}
            </p>
          )}

          {createdDocNo && (
            <p className="form-success" role="status">
              บันทึกรายการสำเร็จ เลขที่เอกสาร: {createdDocNo}
            </p>
          )}
          {successMessage && (
            <p className="form-success" role="status">
              {successMessage}
            </p>
          )}

          <button
            type="submit"
            className="transaction-form__submit"
            disabled={
              transactionMutation.isPending ||
              activeProducts.length === 0 ||
              activeWarehouses.length === 0
            }
          >
            {transactionMutation.isPending
              ? "กำลังบันทึก..."
              : transactionType === "receive"
                ? "บันทึกรับสินค้า"
                : transactionType === "issue"
                  ? "บันทึกเบิกสินค้า"
                  : transactionType === "transfer"
                    ? "บันทึกโอนสินค้า"
                    : "บันทึกปรับยอดสินค้า"}
          </button>
        </form>
      </QueryState>
    </section>
  );
}

export default NewTransactionPage;
