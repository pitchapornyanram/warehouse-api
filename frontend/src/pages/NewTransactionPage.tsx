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
import type {
  AdjustRequest,
  AdjustResult,
  ReceiveRequest,
  TransferRequest,
} from "../api/types";
import { useUser } from "../contexts/UserContext";
import QueryState from "../components/QueryState";
import AvailableStock from "../components/AvailableStock";
import { queryKeys } from "../lib/queryKeys";
import { sumQuantityByProduct } from "../lib/stock";
import { getErrorMessage, hasErrorCode } from "../api/errors";

type TransactionType = "receive" | "issue" | "transfer" | "adjust";
interface TransactionLineForm {
  id: number;
  productId: string;
  quantity: string;
}

type TransactionVariables =
  | {
      type: "receive";
      data: ReceiveRequest;
    }
  | {
      type: "issue";
      data: ReceiveRequest;
    }
  | {
      type: "transfer";
      data: TransferRequest;
    }
  | {
      type: "adjust";
      data: AdjustRequest;
    };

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

  const [formError, setFormError] = useState("");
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
      setFormError("");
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
        // กรณียอดสินค้าไม่เปลี่ยนแปลง
        setCreatedDocNo("");
        setSuccessMessage(result.message);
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
  const requestedByProduct = sumQuantityByProduct(lines);

  function updateLine(
    id: number,
    field: "productId" | "quantity",
    value: string,
  ) {
    setLines((currentLines) =>
      currentLines.map((line) =>
        line.id === id ? { ...line, [field]: value } : line,
      ),
    );
    setCreatedDocNo("");
    setFormError("");
  }

  function addLine() {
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
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    setCreatedDocNo("");

    // 1. ตรวจสอบคลังสินค้า
    if (transactionType === "transfer") {
      if (!fromWarehouseId || !toWarehouseId) {
        setFormError("กรุณาเลือกคลังต้นทางและคลังปลายทาง");
        return;
      }

      if (fromWarehouseId === toWarehouseId) {
        setFormError("คลังต้นทางและปลายทางต้องไม่เป็นคลังเดียวกัน");
        return;
      }
    } else if (!warehouseId) {
      setFormError("กรุณาเลือกคลังสินค้า");
      return;
    }

    // 2. ตรวจสอบรายการสินค้า
    if (lines.length === 0) {
      setFormError("กรุณาเพิ่มรายการสินค้า");
      return;
    }

    const invalidLine = lines.some((line) => {
      const productId = Number(line.productId);
      const quantity = Number(line.quantity);

      return (
        !Number.isInteger(productId) ||
        productId <= 0 ||
        !Number.isInteger(quantity) ||
        quantity < (transactionType === "adjust" ? 0 : 1)
      );
    });

    if (invalidLine) {
      setFormError(
        "กรุณาเลือกสินค้าและระบุจำนวนเป็นจำนวนเต็มตามเงื่อนไขของรายการ",
      );
      return;
    }

    // 3. เตรียมรายการสินค้า
    const quantityLines = lines.map((line) => ({
      product_id: Number(line.productId),
      quantity: Number(line.quantity),
    }));

    // 4. แยกการสร้าง Request ตามประเภท
    if (transactionType === "transfer") {
      const data: TransferRequest = {
        from_warehouse_id: Number(fromWarehouseId),
        to_warehouse_id: Number(toWarehouseId),
        lines: quantityLines,
      };

      transactionMutation.mutate({
        type: "transfer",
        data,
      });
    } else if (transactionType === "adjust") {
      const data: AdjustRequest = {
        warehouse_id: Number(warehouseId),
        lines: lines.map((line) => ({
          product_id: Number(line.productId),
          actual_quantity: Number(line.quantity),
        })),
      };

      transactionMutation.mutate({
        type: "adjust",
        data,
      });
    } else {
      const data: ReceiveRequest = {
        warehouse_id: Number(warehouseId),
        lines: quantityLines,
      };

      if (transactionType === "receive") {
        transactionMutation.mutate({
          type: "receive",
          data,
        });
      } else {
        transactionMutation.mutate({
          type: "issue",
          data,
        });
      }
    }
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
        <form className="transaction-form" onSubmit={handleSubmit}>
          <div className="transaction-form__field">
            <label htmlFor="transaction-type">ประเภทการทำรายการ</label>
            <select
              id="transaction-type"
              value={transactionType}
              disabled={transactionMutation.isPending}
              onChange={(event) => {
                setTransactionType(event.target.value as TransactionType);
                setCreatedDocNo("");
                setFormError("");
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
                  required
                  disabled={transactionMutation.isPending}
                  onChange={(event) => {
                    const value = event.target.value;
                    setFromWarehouseId(value);

                    if (value === toWarehouseId) {
                      setToWarehouseId("");
                    }

                    setFormError("");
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
              </div>

              <div className="transaction-form__field">
                <label htmlFor="to-warehouse">คลังปลายทาง</label>
                <select
                  id="to-warehouse"
                  value={toWarehouseId}
                  required
                  disabled={transactionMutation.isPending}
                  onChange={(event) => {
                    setToWarehouseId(event.target.value);
                    setFormError("");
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
              </div>
            </>
          ) : (
            <div className="transaction-form__field">
              <label htmlFor="transaction-warehouse">คลังสินค้า</label>
              <select
                id="transaction-warehouse"
                value={warehouseId}
                required
                disabled={transactionMutation.isPending}
                onChange={(event) => {
                  setWarehouseId(event.target.value);
                  setFormError("");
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

              return (
                <div className="transaction-form__line" key={line.id}>
                  <div className="transaction-form__field">
                    <label htmlFor={`product-${line.id}`}>
                      สินค้ารายการที่ {index + 1}
                    </label>
                    <select
                      id={`product-${line.id}`}
                      value={line.productId}
                      required
                      disabled={transactionMutation.isPending}
                      onChange={(event) =>
                        updateLine(line.id, "productId", event.target.value)
                      }
                    >
                      <option value="">เลือกสินค้า</option>
                      {activeProducts.map((product) => (
                        <option key={product.id} value={product.id}>
                          {product.sku} - {product.name}
                        </option>
                      ))}
                    </select>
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
                      required
                      value={line.quantity}
                      aria-describedby={hasStockHint ? stockHintId : undefined}
                      disabled={transactionMutation.isPending}
                      onChange={(event) =>
                        updateLine(line.id, "quantity", event.target.value)
                      }
                    />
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
                          ? (requestedByProduct.get(productId) ?? 0)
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

          {formError && (
            <p className="form-error" role="alert">
              {formError}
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
