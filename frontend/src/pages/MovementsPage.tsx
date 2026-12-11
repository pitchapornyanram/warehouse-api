import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useState } from "react";
import {
  listMovements,
  listProducts,
  listWarehouses,
  reverseTransaction,
} from "../api/endpoints";
import type { MovementParams } from "../api/types";
import { useUser } from "../contexts/useUser";
import Pagination from "../components/Pagination";
import QueryState from "../components/QueryState";
import ScrollableTable from "../components/ScrollableTable";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { getErrorMessage } from "../api/errors";
import { queryKeys } from "../lib/queryKeys";
import { useQueryParams } from "../hooks/useQueryParams";
import { documentTypeLabel } from "../lib/labels";
import { formatDateTime } from "../lib/format";

const PAGE_SIZE = 20;
const OPTION_PAGE_SIZE = 100;

function MovementsPage() {
  const { currentUser } = useUser();
  const [selectedDocumentId, setSelectedDocumentId] = useState<number | null>(
    null,
  );
  const [successMessage, setSuccessMessage] = useState("");

  const queryClient = useQueryClient();

  const reversalMutation = useMutation({
    mutationFn: (documentId: number) => reverseTransaction(documentId),

    onSuccess: async (result) => {
      setSuccessMessage(`กลับรายการ ${result.doc_no} สำเร็จ`);
      setSelectedDocumentId(null);

      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: queryKeys.movements.root,
        }),
        queryClient.invalidateQueries({
          queryKey: queryKeys.stockBalances.root,
        }),
        queryClient.invalidateQueries({
          queryKey: queryKeys.lowStock.root,
        }),
      ]);
    },
  });
  const { getString, getOptionalPositiveInt, setParams, setPage } =
    useQueryParams();

  // อ่านค่าตัวกรองจาก URL
  const from = getString("from");
  const to = getString("to");
  const productId = getOptionalPositiveInt("product_id");
  const warehouseId = getOptionalPositiveInt("warehouse_id");
  const page = getOptionalPositiveInt("page") ?? 1;

  // เตรียม parameters สำหรับเรียก API
  const params: MovementParams = {
    page,
    page_size: PAGE_SIZE,
    from: from || undefined,
    to: to || undefined,
    product_id: productId,
    warehouse_id: warehouseId,
  };

  // ดึงประวัติการเคลื่อนไหว
  const movementsQuery = useQuery({
    queryKey: queryKeys.movements.list(currentUser?.id ?? null, params),
    queryFn: () => listMovements(params),
    enabled: currentUser !== null,
  });

  // ดึงรายการสินค้าเพื่อใช้ในตัวกรอง
  const productsQuery = useQuery({
    queryKey: queryKeys.products.list(currentUser?.id ?? null, {
      page: 1,
      page_size: OPTION_PAGE_SIZE,
    }),
    queryFn: () =>
      listProducts({
        page: 1,
        page_size: OPTION_PAGE_SIZE,
      }),
    enabled: currentUser !== null,
  });

  // ดึงรายการคลังสินค้าเพื่อใช้ในตัวกรอง
  const warehousesQuery = useQuery({
    queryKey: queryKeys.warehouses.list(currentUser?.id ?? null, {
      page: 1,
      page_size: OPTION_PAGE_SIZE,
    }),
    queryFn: () =>
      listWarehouses({
        page: 1,
        page_size: OPTION_PAGE_SIZE,
      }),
    enabled: currentUser !== null,
  });

  // เก็บ Movement รายการแรกของแต่ละเอกสาร
  const firstMovementByDocument = new Map<number, number>();

  movementsQuery.data?.data.forEach((movement) => {
    if (!firstMovementByDocument.has(movement.document_id)) {
      firstMovementByDocument.set(movement.document_id, movement.movement_id);
    }
  });

  return (
    <section className="products-page movements-page">
      <div className="products-page__header">
        <h2>ประวัติการเคลื่อนไหว</h2>
        {successMessage && <p role="status">{successMessage}</p>}

        {reversalMutation.error && (
          <p role="alert">{getErrorMessage(reversalMutation.error)}</p>
        )}
      </div>

      <div className="products-page__search">
        <div>
          <label htmlFor="movement-from">ตั้งแต่วันที่</label>
          <input
            id="movement-from"
            type="date"
            value={from}
            max={to || undefined}
            onChange={(event) =>
              setParams({ from: event.target.value || undefined })
            }
          />
        </div>

        <div>
          <label htmlFor="movement-to">ถึงวันที่</label>
          <input
            id="movement-to"
            type="date"
            value={to}
            min={from || undefined}
            onChange={(event) =>
              setParams({ to: event.target.value || undefined })
            }
          />
        </div>

        <div className="movements-filter__field">
          <label htmlFor="movement-product">สินค้า</label>
          <select
            id="movement-product"
            value={productId?.toString() ?? ""}
            onChange={(event) =>
              setParams({
                product_id: event.target.value
                  ? Number(event.target.value)
                  : undefined,
              })
            }
            disabled={productsQuery.isPending}
          >
            <option value="">สินค้าทั้งหมด</option>
            {productsQuery.data?.data.map((product) => (
              <option key={product.id} value={product.id}>
                {product.sku} - {product.name}
              </option>
            ))}
          </select>
        </div>

        <div className="movements-filter__field">
          <label htmlFor="movement-warehouse">คลังสินค้า</label>
          <select
            id="movement-warehouse"
            value={warehouseId?.toString() ?? ""}
            onChange={(event) =>
              setParams({
                warehouse_id: event.target.value
                  ? Number(event.target.value)
                  : undefined,
              })
            }
            disabled={warehousesQuery.isPending}
          >
            <option value="">ทุกคลังสินค้า</option>
            {warehousesQuery.data?.data.map((warehouse) => (
              <option key={warehouse.id} value={warehouse.id}>
                {warehouse.code} - {warehouse.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <QueryState
        isLoading={movementsQuery.isPending}
        error={movementsQuery.error}
        isEmpty={movementsQuery.data?.total === 0}
        emptyMessage="ไม่พบประวัติการเคลื่อนไหว"
        onRetry={() => movementsQuery.refetch()}
      >
        {movementsQuery.data && (
          <>
            <ScrollableTable label="ตารางประวัติการเคลื่อนไหว">
              <table>
                <thead>
                  <tr>
                    <th>วันที่</th>
                    <th>เลขที่เอกสาร</th>
                    <th>ประเภท</th>
                    <th>รหัสสินค้า</th>
                    <th>ชื่อสินค้า</th>
                    <th>คลังสินค้า</th>
                    <th>จำนวนที่เปลี่ยนแปลง</th>
                    <th>สถานะ</th>
                    <th>การดำเนินการ</th>
                  </tr>
                </thead>

                <tbody>
                  {movementsQuery.data.data.map((movement) => (
                    <tr key={movement.movement_id}>
                      <td>
                        {formatDateTime(movement.created_at)}
                      </td>
                      <td>{movement.doc_no}</td>
                      <td>{documentTypeLabel(movement.document_type)}</td>
                      <td>{movement.product_sku}</td>
                      <td>{movement.product_name}</td>
                      <td>
                        {movement.warehouse_code} - {movement.warehouse_name}
                      </td>
                      <td>
                        {movement.quantity_change > 0 ? "+" : ""}
                        {movement.quantity_change}
                      </td>
                      <td>
                        {movement.is_reversed ? "ถูกกลับรายการแล้ว" : "ปกติ"}
                      </td>
                      <td>
                        {firstMovementByDocument.get(movement.document_id) ===
                          movement.movement_id &&
                        movement.document_type !== "reversal" &&
                        !movement.is_reversed ? (
                          <button
                            type="button"
                            onClick={() => {
                              reversalMutation.reset();
                              setSuccessMessage("");
                              setSelectedDocumentId(movement.document_id);
                            }}
                            disabled={reversalMutation.isPending}
                          >
                            กลับรายการ
                          </button>
                        ) : (
                          "—"
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </ScrollableTable>

            <Pagination
              page={movementsQuery.data.page}
              pageSize={movementsQuery.data.page_size}
              total={movementsQuery.data.total}
              onPageChange={setPage}
            />
          </>
        )}
      </QueryState>
      <ConfirmDialog
        open={selectedDocumentId !== null}
        title="ยืนยันการกลับรายการ"
        message={
          reversalMutation.error
            ? getErrorMessage(reversalMutation.error)
            : "คุณต้องการกลับรายการเอกสารนี้ใช่หรือไม่? ระบบจะสร้างเอกสารกลับรายการและปรับยอดสินค้าโดยอัตโนมัติ"
        }
        confirmLabel="ยืนยันการกลับรายการ"
        cancelLabel="ยกเลิก"
        isSubmitting={reversalMutation.isPending}
        onConfirm={() => {
          if (selectedDocumentId !== null) {
            reversalMutation.mutate(selectedDocumentId);
          }
        }}
        onCancel={() => {
          setSelectedDocumentId(null);
          reversalMutation.reset();
        }}
      />
    </section>
  );
}

export default MovementsPage;
