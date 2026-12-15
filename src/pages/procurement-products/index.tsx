import { useCallback, useEffect, useMemo, useState } from "react";

import {
  AppDrawer,
  AppHeader,
  DeleteProcurementProductDialog,
  ProcurementProductIsOrderedDialog,
  ProcurementProductsTotals,
  TableContainer,
  UnsavedChangesDialog,
} from "@containers";
import { api } from "@services";
import { useStore } from "@store";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { Button, Checkbox, DataTable, TableFooter, TextField } from "@ui-kit";

import { ProcurementProductForm } from "../../forms/procurement-product-form";
import { emptyProcurementProduct } from "../../forms/procurement-product-form/procurement-product-form.consts";
import { useProcurementProductHeaders } from "./hooks/useProcurementProductHeaders";

export const ProcurementProductsPage = () => {
  const navigate = useNavigate();
  const { page, pageSize } = useSearch({ from: "/auth/procurement-products" });
  const [amdRate, setAmdRate] = useState(369);
  const { headers } = useProcurementProductHeaders(amdRate);
  const params = useMemo(
    () => ({
      page,
      pageSize,
    }),
    [page, pageSize]
  );
  const [loading, setLoading] = useState(false);
  const [items, setItems] = useState<
    {
      price?: number;
      quantity?: number;
      deliveryInsideCost?: number;
      paymentFee?: number;
      cartonQuantity?: number;
      cartonWeight?: number;
      cartonSize?: { length?: number; width?: number; height?: number };
      isOrdered?: boolean;
      amdRate?: number;
      totalChargedWeight?: number;
      pricePerKg?: number;
      importTax?: number;
    }[]
  >([]);
  const [totalPages, setTotalPages] = useState(0);
  const [totalRecords, setTotalRecords] = useState(0);
  const [showOnlyOrderedProducts, setShowOnlyOrderedProducts] = useState(false);
  const itemsForTotals = useMemo(
    () => (showOnlyOrderedProducts ? items.filter((item) => !!item.isOrdered) : items),
    [items, showOnlyOrderedProducts]
  );
  const procurementProduct = useStore((s) => s.procurementProduct);
  const setProcurementProduct = useStore((s) => s.setProcurementProduct);
  const setDialogMode = useStore((s) => s.setDialogMode);

  const handlePageChange = (nextPage: number) => {
    void navigate({
      to: "/procurement-products",
      search: { page: nextPage, pageSize },
      replace: true,
    });
  };

  const handlePerPageChange = (nextPageSize: string | number) => {
    void navigate({
      to: "/procurement-products",
      search: { page: 1, pageSize: +nextPageSize },
      replace: true,
    });
  };

  const handleAddClick = () => {
    setProcurementProduct(emptyProcurementProduct);
    setDialogMode("create");
  };

  const getProcurementProducts = useCallback(async () => {
    try {
      setLoading(true);

      const { data } = await api.get("/procurement-products", { params });

      setItems(data.items);
      setTotalPages(data.totalPages);
      setTotalRecords(data.totalRecords);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [params]);

  useEffect(() => {
    void getProcurementProducts();
  }, [getProcurementProducts]);

  return (
    <div>
      <AppHeader
        title="Procurement Products"
        MainButton={<Button onClick={handleAddClick}>Add Procurement Product</Button>}
      />

      <div className="flex gap-3 p-4 pb-0">
        <TextField
          placeholder="Enter AMD rate"
          type="number"
          value={amdRate}
          onChange={(e) => setAmdRate(+e.target.value)}
        />

        <Checkbox
          label="Show only ordered products"
          checked={showOnlyOrderedProducts}
          onCheckedChange={(checked) => setShowOnlyOrderedProducts(!!checked)}
        />
      </div>

      <TableContainer itemsLength={itemsForTotals.length}>
        <div className="overflow-auto">
          <DataTable headers={headers} items={itemsForTotals} loading={loading} hideFooter />
        </div>

        <table className="w-full">
          <TableFooter
            headersLength={headers.length}
            page={params.page}
            onPageChange={handlePageChange}
            itemsPerPage={params.pageSize}
            onItemsPerPageChange={handlePerPageChange}
            pageCount={totalPages}
            itemsTotalCount={totalRecords}
          />
        </table>
      </TableContainer>

      <ProcurementProductsTotals items={itemsForTotals} amdRate={amdRate} />

      <AppDrawer open={!!procurementProduct} onOpenChange={() => setProcurementProduct(null)} size="lg">
        <ProcurementProductForm onSuccess={getProcurementProducts} />
      </AppDrawer>

      <UnsavedChangesDialog />

      <ProcurementProductIsOrderedDialog onSuccess={getProcurementProducts} />

      <DeleteProcurementProductDialog onSuccess={getProcurementProducts} />
    </div>
  );
};
