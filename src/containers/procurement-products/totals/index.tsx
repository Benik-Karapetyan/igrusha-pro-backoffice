import { FC, useMemo } from "react";

import { Typography } from "@ui-kit";
import { calculateVolumetricWeight, formatCurrency } from "@utils";

interface ProcurementProductTotalItem {
  price?: number;
  quantity?: number;
  deliveryInsideCost?: number;
  paymentFee?: number;
  cartonQuantity?: number;
  cartonWeight?: number;
  cartonSize?: { length?: number; width?: number; height?: number };
  amdRate?: number;
  totalChargedWeight?: number;
  pricePerKg?: number;
  importTax?: number;
}

interface ProcurementProductsTotalsProps {
  items: ProcurementProductTotalItem[];
  amdRate: number;
}

export const ProcurementProductsTotals: FC<ProcurementProductsTotalsProps> = ({ items, amdRate }) => {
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
    return items.reduce<{
      productsAmount: number;
      deliveryAmount: number;
      paymentFeeAmount: number;
      totalAmount: number;
      productsAmountAmd: number;
      deliveryAmountAmd: number;
      paymentFeeAmountAmd: number;
      totalAmountAmd: number;
    }>(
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
  }, [items, amdRate]);
  const amountBreakdown = `(${formatCurrency(productsAmount, "USD", "en-US")} / ${formatCurrency(deliveryAmount, "USD", "en-US")} / ${formatCurrency(paymentFeeAmount, "USD", "en-US")})`;
  const amountBreakdownAmd = `(${formatCurrency(productsAmountAmd)} / ${formatCurrency(deliveryAmountAmd)} / ${formatCurrency(paymentFeeAmountAmd)})`;
  const totalWeight = useMemo(
    () =>
      items.reduce((sum, item) => {
        const quantity = typeof item.quantity === "number" ? item.quantity : 0;
        const cartonQuantity = typeof item.cartonQuantity === "number" ? item.cartonQuantity : 0;
        const cartonWeight = typeof item.cartonWeight === "number" ? item.cartonWeight : 0;

        if (!cartonQuantity) return sum;

        return sum + (quantity / cartonQuantity) * cartonWeight;
      }, 0),
    [items]
  );
  const totalVolumetricWeight = useMemo(
    () =>
      items.reduce((sum, item) => {
        const quantity = typeof item.quantity === "number" ? item.quantity : 0;
        const cartonQuantity = typeof item.cartonQuantity === "number" ? item.cartonQuantity : 0;
        const cartonWeight = typeof item.cartonWeight === "number" ? item.cartonWeight : 0;
        const length = typeof item.cartonSize?.length === "number" ? item.cartonSize.length : 0;
        const width = typeof item.cartonSize?.width === "number" ? item.cartonSize.width : 0;
        const height = typeof item.cartonSize?.height === "number" ? item.cartonSize.height : 0;

        return sum + calculateVolumetricWeight(length, width, height, quantity, cartonQuantity, cartonWeight);
      }, 0),
    [items]
  );
  const { totalChargedWeight, totalWeightCharge, totalWeightChargeUsd } = useMemo(() => {
    return items.reduce<{
      totalChargedWeight: number;
      totalWeightCharge: number;
      totalWeightChargeUsd: number;
    }>(
      (acc, item) => {
        const quantity = typeof item.quantity === "number" ? item.quantity : 0;
        const cartonQuantity = typeof item.cartonQuantity === "number" ? item.cartonQuantity : 0;
        const cartonWeight = typeof item.cartonWeight === "number" ? item.cartonWeight : 0;
        const length = typeof item.cartonSize?.length === "number" ? item.cartonSize.length : 0;
        const width = typeof item.cartonSize?.width === "number" ? item.cartonSize.width : 0;
        const height = typeof item.cartonSize?.height === "number" ? item.cartonSize.height : 0;
        const weight =
          typeof item.totalChargedWeight === "number" && item.totalChargedWeight > 0
            ? item.totalChargedWeight
            : calculateVolumetricWeight(length, width, height, quantity, cartonQuantity, cartonWeight);
        const pricePerKg = typeof item.pricePerKg === "number" && item.pricePerKg > 0 ? item.pricePerKg : 0;
        const rate = typeof item.amdRate === "number" && item.amdRate > 0 ? item.amdRate : amdRate;
        const charge = weight * pricePerKg;

        return {
          totalChargedWeight: acc.totalChargedWeight + weight,
          totalWeightCharge: acc.totalWeightCharge + charge,
          totalWeightChargeUsd: acc.totalWeightChargeUsd + (rate > 0 ? charge / rate : 0),
        };
      },
      { totalChargedWeight: 0, totalWeightCharge: 0, totalWeightChargeUsd: 0 }
    );
  }, [items, amdRate]);
  const { totalImportTax, totalImportTaxUsd } = useMemo(
    () =>
      items.reduce<{ totalImportTax: number; totalImportTaxUsd: number }>(
        (sum, item) => {
          if (typeof item.price !== "number" || typeof item.quantity !== "number" || item.quantity <= 0) return sum;

          const importTax = typeof item.importTax === "number" && item.importTax > 0 ? item.importTax : 0;

          if (!importTax) return sum;

          const products = item.price * item.quantity;
          const delivery = typeof item.deliveryInsideCost === "number" ? item.deliveryInsideCost : 0;
          const paymentFee = typeof item.paymentFee === "number" ? item.paymentFee : 0;
          const rate = typeof item.amdRate === "number" && item.amdRate > 0 ? item.amdRate : amdRate;
          let costBeforeTax = ((products + delivery + paymentFee) / item.quantity) * rate;
          const pricePerKg = typeof item.pricePerKg === "number" && item.pricePerKg > 0 ? item.pricePerKg : null;

          if (pricePerKg) {
            let oneItemWeight: number | null = null;

            if (typeof item.totalChargedWeight === "number" && item.totalChargedWeight > 0) {
              oneItemWeight = item.totalChargedWeight / item.quantity;
            } else if (
              typeof item.cartonQuantity === "number" &&
              item.cartonQuantity > 0 &&
              typeof item.cartonWeight === "number" &&
              typeof item.cartonSize?.length === "number" &&
              typeof item.cartonSize.width === "number" &&
              typeof item.cartonSize.height === "number"
            ) {
              oneItemWeight =
                calculateVolumetricWeight(
                  item.cartonSize.length,
                  item.cartonSize.width,
                  item.cartonSize.height,
                  item.quantity,
                  item.cartonQuantity,
                  item.cartonWeight
                ) / item.quantity;
            }

            if (oneItemWeight == null) return sum;

            costBeforeTax += pricePerKg * oneItemWeight;
          }

          const tax = costBeforeTax * (importTax / 100) * item.quantity;

          return {
            totalImportTax: sum.totalImportTax + tax,
            totalImportTaxUsd: sum.totalImportTaxUsd + (rate > 0 ? tax / rate : 0),
          };
        },
        { totalImportTax: 0, totalImportTaxUsd: 0 }
      ),
    [items, amdRate]
  );

  return (
    <div className="px-4">
      <div className="flex items-center justify-end border bg-white">
        <div className="flex w-max shrink-0 flex-col items-start gap-1 border-r px-6 py-4">
          <Typography variant="body-lg">Total Before Importing</Typography>
          <div className="flex items-center gap-3">
            <div>
              <Typography variant="body-lg" color="success">
                {formatCurrency(totalAmount, "USD", "en-US")}
              </Typography>
              <Typography color="success">{amountBreakdown}</Typography>
            </div>

            <div className="h-10 border-l" />

            <div>
              <Typography variant="body-lg" color="success">
                {formatCurrency(totalAmountAmd, "AMD", "hy-AM")}
              </Typography>
              <Typography color="success">{amountBreakdownAmd}</Typography>
            </div>
          </div>
        </div>

        <div className="flex w-max shrink-0 flex-col items-start gap-1 border-r px-6 py-4">
          <Typography variant="body-lg">Total Weight Charge</Typography>
          <Typography variant="body-lg" color="success">
            {formatCurrency(totalWeightCharge)}
          </Typography>
        </div>

        <div className="flex w-max shrink-0 flex-col items-start gap-1 border-r px-6 py-4">
          <Typography variant="body-lg">Total Import Tax</Typography>
          <Typography variant="body-lg" color="success">
            {formatCurrency(totalImportTax)}
          </Typography>
        </div>

        <div className="flex w-max shrink-0 flex-col items-start gap-1 border-r px-6 py-4">
          <Typography variant="body-lg">Total After Importing</Typography>
          <div className="flex items-center gap-3">
            <Typography variant="body-lg" color="success">
              {formatCurrency(totalAmount + totalWeightChargeUsd + totalImportTaxUsd, "USD", "en-US")}
            </Typography>

            <div className="h-4 border-l" />

            <Typography variant="body-lg" color="success">
              {formatCurrency(totalAmountAmd + totalWeightCharge + totalImportTax)}
            </Typography>
          </div>
        </div>

        <div className="flex w-max shrink-0 flex-col items-start gap-1 px-6 py-4">
          <Typography variant="body-lg">Total Weight</Typography>
          <div className="flex flex-col gap-1">
            <Typography variant="body-lg" color="success">
              Actual: {totalWeight.toFixed(2)} kg
            </Typography>
            <Typography variant="body-lg" color="success">
              Volumetric: {totalVolumetricWeight.toFixed(2)} kg
            </Typography>
            <Typography variant="body-lg" color="success">
              Charged: {totalChargedWeight.toFixed(2)} kg
            </Typography>
          </div>
        </div>
      </div>
    </div>
  );
};
