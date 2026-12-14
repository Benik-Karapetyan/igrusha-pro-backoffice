import { useCallback, useEffect, useMemo, useState } from "react";

import {
  AppDrawer,
  AppHeader,
  DeleteProcurementProductDialog,
  ProcurementProductIsOrderedDialog,
  TableContainer,
  UnsavedChangesDialog,
} from "@containers";
import { api } from "@services";
import { useStore } from "@store";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { Button, Checkbox, DataTable, TableFooter, TextField, Typography } from "@ui-kit";
import { calculateVolumetricWeight, formatCurrency } from "@utils";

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
    }[]
  >([]);
  const [totalPages, setTotalPages] = useState(0);
  const [totalRecords, setTotalRecords] = useState(0);
  const [showOnlyOrderedProducts, setShowOnlyOrderedProducts] = useState(false);
  const itemsForTotals = useMemo(
    () => (showOnlyOrderedProducts ? items.filter((item) => !!item.isOrdered) : items),
    [items, showOnlyOrderedProducts]
  );
  const {
    totalAmount,
    productsAmount,
    deliveryAmount,
    paymentFeeAmount,
    totalAmountAmd,
    productsAmountAmd,
    deliveryAmountAmd,
    paymentFeeAmountAmd,
  } = useMemo(() => {
    return itemsForTotals.reduce(
      (acc, item) => {
        const price = typeof item.price === "number" ? item.price : 0;
        const quantity = typeof item.quantity === "number" ? item.quantity : 0;
        const deliveryInsideCost = typeof item.deliveryInsideCost === "number" ? item.deliveryInsideCost : 0;
        const paymentFee = typeof item.paymentFee === "number" ? item.paymentFee : 0;
        const rate = typeof item.amdRate === "number" && item.amdRate > 0 ? item.amdRate : amdRate;
        const products = price * quantity;
        const productsAmd = products * rate;
        const deliveryAmd = deliveryInsideCost * rate;
        const paymentFeeAmd = paymentFee * rate;

        return {
          productsAmount: acc.productsAmount + products,
          deliveryAmount: acc.deliveryAmount + deliveryInsideCost,
          paymentFeeAmount: acc.paymentFeeAmount + paymentFee,
          totalAmount: acc.totalAmount + products + deliveryInsideCost + paymentFee,
          productsAmountAmd: acc.productsAmountAmd + productsAmd,
          deliveryAmountAmd: acc.deliveryAmountAmd + deliveryAmd,
          paymentFeeAmountAmd: acc.paymentFeeAmountAmd + paymentFeeAmd,
          totalAmountAmd: acc.totalAmountAmd + productsAmd + deliveryAmd + paymentFeeAmd,
        };
      },
      {
        productsAmount: 0,
        deliveryAmount: 0,
        paymentFeeAmount: 0,
        totalAmount: 0,
        productsAmountAmd: 0,
        deliveryAmountAmd: 0,
        paymentFeeAmountAmd: 0,
        totalAmountAmd: 0,
      }
    );
  }, [itemsForTotals, amdRate]);
  const amountBreakdown = `(${formatCurrency(productsAmount, "USD", "en-US")} / ${formatCurrency(deliveryAmount, "USD", "en-US")} / ${formatCurrency(paymentFeeAmount, "USD", "en-US")})`;
  const amountBreakdownAmd = `(${formatCurrency(productsAmountAmd)} / ${formatCurrency(deliveryAmountAmd)} / ${formatCurrency(paymentFeeAmountAmd)})`;
  const totalWeight = useMemo(
    () =>
      itemsForTotals.reduce((sum, item) => {
        const quantity = typeof item.quantity === "number" ? item.quantity : 0;
        const cartonQuantity = typeof item.cartonQuantity === "number" ? item.cartonQuantity : 0;
        const cartonWeight = typeof item.cartonWeight === "number" ? item.cartonWeight : 0;

        if (!cartonQuantity) return sum;

        return sum + (quantity / cartonQuantity) * cartonWeight;
      }, 0),
    [itemsForTotals]
  );
  const totalVolumetricWeight = useMemo(
    () =>
      itemsForTotals.reduce((sum, item) => {
        const quantity = typeof item.quantity === "number" ? item.quantity : 0;
        const cartonQuantity = typeof item.cartonQuantity === "number" ? item.cartonQuantity : 0;
        const cartonWeight = typeof item.cartonWeight === "number" ? item.cartonWeight : 0;
        const length = typeof item.cartonSize?.length === "number" ? item.cartonSize.length : 0;
        const width = typeof item.cartonSize?.width === "number" ? item.cartonSize.width : 0;
        const height = typeof item.cartonSize?.height === "number" ? item.cartonSize.height : 0;

        return sum + calculateVolumetricWeight(length, width, height, quantity, cartonQuantity, cartonWeight);
      }, 0),
    [itemsForTotals]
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

      <div className="px-4">
        <div className="flex items-center justify-end gap-3 border bg-white px-6 py-4">
          <Typography variant="body-lg">Total Amount For Given Products:</Typography>
          <div>
            <Typography variant="body-lg" color="success">
              {formatCurrency(totalAmount, "USD", "en-US")}
            </Typography>
            <Typography color="success">{amountBreakdown}</Typography>
          </div>

          <div className="h-10 w-0.5 bg-black" />

          <div>
            <Typography variant="body-lg" color="success">
              {formatCurrency(totalAmountAmd, "AMD", "hy-AM")}
            </Typography>
            <Typography color="success">{amountBreakdownAmd}</Typography>
          </div>

          <div className="h-10 w-0.5 bg-black" />

          <Typography variant="body-lg">Total Weight:</Typography>
          <Typography variant="body-lg" color="success">
            {totalWeight.toFixed(2)} kg
          </Typography>

          <div className="h-10 w-0.5 bg-black" />

          <Typography variant="body-lg">Total Volumetric Weight:</Typography>
          <Typography variant="body-lg" color="success">
            {totalVolumetricWeight.toFixed(2)} kg
          </Typography>
        </div>
      </div>

      <AppDrawer open={!!procurementProduct} onOpenChange={() => setProcurementProduct(null)} size="lg">
        <ProcurementProductForm onSuccess={getProcurementProducts} />
      </AppDrawer>

      <UnsavedChangesDialog />

      <ProcurementProductIsOrderedDialog onSuccess={getProcurementProducts} />

      <DeleteProcurementProductDialog onSuccess={getProcurementProducts} />
    </div>
  );
};
