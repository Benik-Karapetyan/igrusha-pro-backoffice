import { TableSwitchCell } from "@containers";
import { ProcurementProductFormValues } from "@forms";
import { mdiMinus } from "@mdi/js";
import { useStore } from "@store";
import { Button, HeaderItem, Icon, TableItem } from "@ui-kit";
import { calculateVolumetricWeight, deleteIcon, editIcon, formatCurrency } from "@utils";
import { format } from "date-fns";

export const useProcurementProductHeaders = (amdRate: number) => {
  const setProcurementProduct = useStore((s) => s.setProcurementProduct);
  const setSelectedProcurementProduct = useStore((s) => s.setSelectedProcurementProduct);
  const setSelectedProcurementProductId = useStore((s) => s.setSelectedProcurementProductId);

  const handleIsOrderedClick = (item: TableItem) => {
    setSelectedProcurementProduct({
      _id: item._id as string,
      isOrdered: item.isOrdered as boolean,
    });
  };

  const handleEdit = (item: TableItem) => {
    setProcurementProduct({
      ...item,
      paymentFee: typeof item.paymentFee === "number" ? item.paymentFee : "",
      amdRate: typeof item.amdRate === "number" ? item.amdRate : "",
      totalChargedWeight: typeof item.totalChargedWeight === "number" ? item.totalChargedWeight : "",
      pricePerKg: typeof item.pricePerKg === "number" ? item.pricePerKg : "",
      importTax: typeof item.importTax === "number" ? item.importTax : "",
    } as unknown as ProcurementProductFormValues);
  };

  const handleDelete = (item: TableItem) => {
    setSelectedProcurementProductId(item._id as string);
  };

  const getAmdRate = (item: TableItem) =>
    typeof item.amdRate === "number" && item.amdRate > 0 ? item.amdRate : amdRate;

  const getOneItemWeight = (item: TableItem) => {
    if (typeof item.quantity !== "number" || item.quantity <= 0) return null;

    if (typeof item.totalChargedWeight === "number" && item.totalChargedWeight > 0) {
      return item.totalChargedWeight / item.quantity;
    }

    if (
      typeof item.cartonQuantity === "number" &&
      item.cartonQuantity > 0 &&
      typeof item.cartonWeight === "number" &&
      typeof item.cartonSize === "object" &&
      typeof item.cartonSize.length === "number" &&
      typeof item.cartonSize.width === "number" &&
      typeof item.cartonSize.height === "number"
    ) {
      return (
        calculateVolumetricWeight(
          item.cartonSize.length,
          item.cartonSize.width,
          item.cartonSize.height,
          item.quantity,
          item.cartonQuantity,
          item.cartonWeight
        ) / item.quantity
      );
    }

    return null;
  };

  const getItemCost = (item: TableItem) => {
    if (typeof item.price !== "number" || typeof item.quantity !== "number" || item.quantity <= 0) return null;

    const products = item.price * item.quantity;
    const delivery = typeof item.deliveryInsideCost === "number" ? item.deliveryInsideCost : 0;
    const paymentFee = typeof item.paymentFee === "number" ? item.paymentFee : 0;
    let costBeforeTax = ((products + delivery + paymentFee) / item.quantity) * getAmdRate(item);
    const pricePerKg = typeof item.pricePerKg === "number" && item.pricePerKg > 0 ? item.pricePerKg : null;

    if (pricePerKg) {
      const oneItemWeight = getOneItemWeight(item);

      if (oneItemWeight == null) return null;

      costBeforeTax += pricePerKg * oneItemWeight;
    }

    const importTax = typeof item.importTax === "number" && item.importTax > 0 ? item.importTax : 0;
    const costAfterTax = costBeforeTax + costBeforeTax * (importTax / 100);

    return {
      costBeforeTax,
      costAfterTax,
      taxAmount: costAfterTax - costBeforeTax,
    };
  };

  const headers: HeaderItem[] = [
    {
      text: "product image",
      value: (item) =>
        typeof item.url === "string" && item.image && typeof item.image === "string" ? (
          <a href={item.url} target="_blank" className="block py-3">
            <img src={item.image} alt="" className="h-[124px] min-h-[124px] w-[124px] min-w-[124px] object-cover" />
          </a>
        ) : (
          <Icon name={mdiMinus} dense />
        ),
      width: 148,
      maxWidth: 148,
    },
    {
      text: "price",
      value: (item) =>
        typeof item.price === "number" ? (
          <div className="flex flex-col gap-1">
            <div>{formatCurrency(item.price, "USD", "en-US")}</div>
            <div>{formatCurrency(item.price * getAmdRate(item))}</div>
          </div>
        ) : (
          <Icon name={mdiMinus} dense />
        ),
    },
    {
      text: "carton",
      value: (item) => (
        <div className="flex flex-col gap-1">
          {typeof item.cartonQuantity === "number" ? (
            <div>Quantity: {item.cartonQuantity}</div>
          ) : (
            <Icon name={mdiMinus} dense />
          )}

          {typeof item.cartonWeight === "number" ? (
            <div>Weight: {item.cartonWeight} kg</div>
          ) : (
            <Icon name={mdiMinus} dense />
          )}

          {typeof item.cartonSize === "object" &&
          typeof item.cartonSize.length === "number" &&
          typeof item.cartonSize.width === "number" &&
          typeof item.cartonSize.height === "number" ? (
            <div>
              Size: {item.cartonSize.length} x {item.cartonSize.width} x {item.cartonSize.height}
            </div>
          ) : (
            <Icon name={mdiMinus} dense />
          )}
        </div>
      ),
    },
    {
      text: "quantity",
      value: "quantity",
    },
    {
      text: "delivery inside cost",
      value: (item) => (
        <div className="flex flex-col gap-1">
          {typeof item.deliveryInsideCost === "number" ? (
            <div className="flex gap-1">
              <div>Cost: </div>
              <div>{formatCurrency(item.deliveryInsideCost, "USD", "en-US")}</div>
              <div>/</div>
              <div>{formatCurrency(item.deliveryInsideCost * getAmdRate(item))}</div>
            </div>
          ) : (
            <Icon name={mdiMinus} dense />
          )}

          {typeof item.deliveryInsideDuration === "string" ? (
            <div className="flex gap-1" title={item.deliveryInsideDuration}>
              <div>Duration: </div>
              <div className="max-w-[120px] truncate">{item.deliveryInsideDuration}</div>
            </div>
          ) : (
            <Icon name={mdiMinus} dense />
          )}
        </div>
      ),
    },
    {
      text: "payment fee",
      value: (item) =>
        typeof item.paymentFee === "number" ? (
          <div className="flex flex-col gap-1">
            <div>{formatCurrency(item.paymentFee, "USD", "en-US")}</div>
            <div>{formatCurrency(item.paymentFee * getAmdRate(item))}</div>
          </div>
        ) : (
          <Icon name={mdiMinus} dense />
        ),
    },
    {
      text: "brand",
      value: "brand",
    },
    {
      text: "seller",
      value: (item) =>
        typeof item.seller === "string" ? (
          <div className="whitespace-pre-wrap">{item.seller}</div>
        ) : (
          <Icon name={mdiMinus} dense />
        ),
      maxWidth: 200,
    },
    {
      text: "total cost before import",
      value: (item) => {
        if (typeof item.price !== "number" || typeof item.quantity !== "number") {
          return <Icon name={mdiMinus} dense />;
        }

        const products = item.price * item.quantity;
        const delivery = typeof item.deliveryInsideCost === "number" ? item.deliveryInsideCost : 0;
        const paymentFee = typeof item.paymentFee === "number" ? item.paymentFee : 0;
        const total = products + delivery + paymentFee;
        const rate = getAmdRate(item);
        const oneItemCost = item.quantity > 0 ? total / item.quantity : null;

        return (
          <div className="flex flex-col gap-1">
            <div>
              <div className="flex gap-1">
                <div>{formatCurrency(total, "USD", "en-US")}</div>
                {oneItemCost != null && (
                  <>
                    <div>/</div>
                    <div>{formatCurrency(oneItemCost, "USD", "en-US")}</div>
                  </>
                )}
              </div>
              <div>
                ({formatCurrency(products, "USD", "en-US")} / {formatCurrency(delivery, "USD", "en-US")} /{" "}
                {formatCurrency(paymentFee, "USD", "en-US")})
              </div>
            </div>
            <div>
              <div className="flex gap-1">
                <div>{formatCurrency(total * rate)}</div>
                {oneItemCost != null && (
                  <>
                    <div>/</div>
                    <div>{formatCurrency(oneItemCost * rate)}</div>
                  </>
                )}
              </div>
              <div>
                ({formatCurrency(products * rate)} / {formatCurrency(delivery * rate)} /{" "}
                {formatCurrency(paymentFee * rate)})
              </div>
            </div>
          </div>
        );
      },
    },
    {
      text: "weight",
      value: (item) => (
        <div className="flex flex-col gap-1">
          <div className="flex gap-1">
            <div>Actual:</div>
            {typeof item.quantity === "number" &&
            typeof item.cartonQuantity === "number" &&
            typeof item.cartonWeight === "number" ? (
              <div>{(item.quantity / item.cartonQuantity) * item.cartonWeight} kg</div>
            ) : (
              <Icon name={mdiMinus} dense />
            )}
          </div>

          <div className="flex gap-1">
            <div>Volumetric:</div>
            {typeof item.quantity === "number" &&
            typeof item.cartonQuantity === "number" &&
            typeof item.cartonWeight === "number" &&
            typeof item.cartonSize === "object" &&
            typeof item.cartonSize.length === "number" &&
            typeof item.cartonSize.width === "number" &&
            typeof item.cartonSize.height === "number" ? (
              <div>
                {calculateVolumetricWeight(
                  item.cartonSize.length,
                  item.cartonSize.width,
                  item.cartonSize.height,
                  item.quantity,
                  item.cartonQuantity,
                  item.cartonWeight
                ).toFixed(2)}{" "}
                kg
              </div>
            ) : (
              <Icon name={mdiMinus} dense />
            )}
          </div>

          <div className="flex gap-1">
            <div>Charged:</div>
            {typeof item.totalChargedWeight === "number" ? (
              <div>{item.totalChargedWeight} kg</div>
            ) : (
              <Icon name={mdiMinus} dense />
            )}
          </div>
        </div>
      ),
    },
    {
      text: "price per kg",
      value: (item) =>
        typeof item.pricePerKg === "number" ? (
          <div>{formatCurrency(item.pricePerKg)}</div>
        ) : (
          <Icon name={mdiMinus} dense />
        ),
    },
    {
      text: "item weight",
      value: (item) => {
        const oneItemWeight = getOneItemWeight(item);

        if (oneItemWeight == null) return <Icon name={mdiMinus} dense />;

        return (
          <div className="flex flex-col gap-1">
            <div>{oneItemWeight.toFixed(2)} kg</div>
            {typeof item.pricePerKg === "number" && <div>{formatCurrency(oneItemWeight * item.pricePerKg)}</div>}
          </div>
        );
      },
    },
    {
      text: "import tax",
      value: (item) => {
        if (typeof item.importTax !== "number") return <Icon name={mdiMinus} dense />;

        const itemCost = getItemCost(item);

        return (
          <div className="flex flex-col gap-1">
            <div>{item.importTax}%</div>
            <div>{itemCost ? formatCurrency(itemCost.taxAmount) : <Icon name={mdiMinus} dense />}</div>
          </div>
        );
      },
    },
    {
      text: "item cost",
      value: (item) => {
        const itemCost = getItemCost(item);

        if (!itemCost) return <Icon name={mdiMinus} dense />;

        return <div>{formatCurrency(itemCost.costAfterTax)}</div>;
      },
    },
    {
      text: "created at",
      value: (item) =>
        typeof item.createdAt === "string" ? (
          format(new Date(item.createdAt), "dd.MM.yyyy")
        ) : (
          <Icon name={mdiMinus} dense />
        ),
    },
    {
      text: "is ordered",
      value: (item) =>
        typeof item.isOrdered === "boolean" || typeof item.isOrdered === "undefined" ? (
          <TableSwitchCell checked={!!item.isOrdered} onClick={() => handleIsOrderedClick(item)} />
        ) : (
          <Icon name={mdiMinus} dense />
        ),
    },
    {
      text: "tracking number",
      value: "trackingNumber",
    },
    {
      text: "amd rate",
      value: "amdRate",
    },
    {
      text: "",
      value: (item) => (
        <div className="flex justify-end gap-3 p-1">
          <Button variant="ghost" size="iconSmall" onClick={() => handleEdit(item)}>
            <Icon name={editIcon} color="icon-primary" />
          </Button>

          <Button variant="ghost" size="iconSmall" onClick={() => handleDelete(item)}>
            <Icon name={deleteIcon} color="icon-error" />
          </Button>
        </div>
      ),
      width: 80,
    },
  ];

  return {
    headers,
  };
};
