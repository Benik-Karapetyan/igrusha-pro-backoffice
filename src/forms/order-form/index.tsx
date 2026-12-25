import { FC, FormEvent, useEffect, useState } from "react";

import { useToast } from "@hooks";
import { api } from "@services";
import { useStore } from "@store";
import { useForm } from "@tanstack/react-form";
import { ENUM_ORDER_PAYMENT_METHOD, ENUM_ORDER_STATUS } from "@types";
import {
  Button,
  Calendar,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  Select,
  Textarea,
  TextField,
  Typography,
} from "@ui-kit";
import { calculateDiscountPercentage, getErrorMessage } from "@utils";
import isEqual from "lodash/isEqual";
import omit from "lodash/omit";

import { ProductFormValues } from "../product-form/product-form.consts";
import { orderCreateStatuses, OrderFormSchema, OrderFormValues, paymentMethods } from "./order-form.consts";
import { OrderProducts } from "./order-products";

interface OrderFormProps {
  onSuccess: () => void;
}

export const OrderForm: FC<OrderFormProps> = ({ onSuccess }) => {
  const toast = useToast();
  const dialogMode = useStore((s) => s.dialogMode);
  const setDrawerType = useStore((s) => s.setDrawerType);
  const setDialogs = useStore((s) => s.setDialogs);
  const defaultValues = useStore((s) => s.order);
  const form = useForm({
    defaultValues,
    validators: {
      onSubmit: OrderFormSchema,
    },
    onSubmit: ({ value }) => {
      if (dialogMode === "create") createOrder(value);
      else updateOrder(value);
    },
  });
  const { Field, Subscribe } = form;
  const [loading, setLoading] = useState(false);
  const hasUnsavedChanges = useStore((s) => s.hasUnsavedChanges);
  const setHasUnsavedChanges = useStore((s) => s.setHasUnsavedChanges);
  const [orderProducts, setOrderProducts] = useState<ProductFormValues[]>([]);

  const handleClose = () => {
    if (hasUnsavedChanges) setDialogs(["unsavedChanges"]);
    else setDrawerType(null);
  };

  const handleChange = () => {
    setHasUnsavedChanges(!isEqual(defaultValues, form.state.values));
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    e.stopPropagation();
    form.handleSubmit();
  };

  const createOrder = async (requestData: OrderFormValues) => {
    try {
      setLoading(true);

      const mappedRequestData = {
        ...omit(
          requestData,
          requestData.orderInstructions ? "" : "orderInstructions",
          requestData.createdAt ? "" : "createdAt",
          requestData.deliveredAt ? "" : "deliveredAt"
        ),
        items: requestData.items.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
          discount: item.finalPrice ? calculateDiscountPercentage(item.finalPrice, item.price) : item.discount || 0,
        })),
      };

      await api.post("/orders/admin", mappedRequestData);

      setDrawerType(null);
      toast.success(`Order has been successfully created!`);
      onSuccess();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const updateOrder = async (requestData: OrderFormValues) => {
    try {
      setLoading(true);

      const mappedRequestData = {
        ...omit(
          requestData,
          "_id",
          "status",
          "deliveredAt",
          requestData.orderInstructions ? "" : "orderInstructions",
          requestData.createdAt ? "" : "createdAt"
        ),
        items: requestData.items.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
          discount: item.finalPrice ? calculateDiscountPercentage(item.finalPrice, item.price) : item.discount || 0,
        })),
      };

      await api.put(`/orders/${defaultValues._id}/admin`, {
        ...mappedRequestData,
      });

      setDrawerType(null);
      toast.success(`Order has been successfully updated!`);
      onSuccess();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    form.setFieldValue("items", [
      ...orderProducts.map((item) => ({
        productId: item._id as string,
        image: item.gallery[0],
        quantity: 1,
        price: item.price as number,
        finalPrice: "" as const,
        discount: item.discount,
      })),
    ]);
    form.setFieldMeta("items", (prev) => ({
      ...prev,
      errors: [],
      errorMap: {},
    }));
    form.validateField("items", "change");
  }, [defaultValues.items, orderProducts, form]);

  return (
    <form className="h-full" onChange={handleChange} onSubmit={handleSubmit}>
      <DrawerHeader>
        <DrawerTitle>{dialogMode === "create" ? "Create Order" : "Update Order"}</DrawerTitle>
      </DrawerHeader>

      <div className="flex h-[calc(100vh_-_8rem)] flex-col gap-4 overflow-auto p-4">
        <div className="flex gap-4">
          {dialogMode === "create" && (
            <div className="flex-1">
              <Field name="status">
                {({ name, state: { value, meta }, handleChange }) => (
                  <Select
                    label="Status"
                    placeholder="Select status"
                    name={name}
                    value={value}
                    items={orderCreateStatuses}
                    errorMessage={meta.errors[0] || ""}
                    onValueChange={(value) =>
                      handleChange(value as ENUM_ORDER_STATUS.OnTheWay | ENUM_ORDER_STATUS.Delivered)
                    }
                  />
                )}
              </Field>
            </div>
          )}

          <div className="flex-1">
            <Field name="paymentMethod">
              {({ name, state: { value, meta }, handleChange }) => (
                <Select
                  label="Payment Method"
                  placeholder="Select payment method"
                  name={name}
                  value={value}
                  items={paymentMethods}
                  errorMessage={meta.errors[0] || ""}
                  onValueChange={(value) => handleChange(value as ENUM_ORDER_PAYMENT_METHOD)}
                />
              )}
            </Field>
          </div>
        </div>

        <Field name="orderInstructions">
          {({ name, state: { value, meta }, handleChange }) => (
            <Textarea
              label="Order Instructions"
              placeholder="Enter order instructions"
              name={name}
              value={value}
              errorMessage={meta.errors[0] || ""}
              onChange={(e) => handleChange(e.target.value)}
            />
          )}
        </Field>

        <Field name="shippingFee">
          {({ name, state: { value, meta }, handleChange }) => (
            <TextField
              label="Shipping Fee"
              placeholder="Enter shipping fee"
              type="number"
              name={name}
              value={value}
              errorMessage={meta.errors[0] || ""}
              onChange={({ target: { value } }) => handleChange(value ? +value : "")}
            />
          )}
        </Field>

        <Field name="items" mode="array">
          {({ state: { value, meta } }) => (
            <div className="flex flex-col gap-2">
              <Typography as="label" variant="heading-5" color="secondary">
                Order Products
              </Typography>

              <div className="flex flex-col gap-2">
                {meta.errors[0] && <span className="text-xs text-error-primary">{meta.errors[0]}</span>}

                {value.map((item, index) => (
                  <div key={item.productId} className="flex items-center gap-2">
                    <img src={item.image} alt={item.productId} width={120} height={120} />

                    <Field name={`items[${index}].quantity`}>
                      {({ state: { value, meta }, handleChange }) => (
                        <TextField
                          label="Quantity"
                          type="number"
                          value={value}
                          errorMessage={meta.errors[0] || ""}
                          onChange={({ target: { value } }) => handleChange(value ? +value : "")}
                        />
                      )}
                    </Field>

                    <Field name={`items[${index}].discount`}>
                      {({ state: { value, meta }, handleChange }) => (
                        <TextField
                          label="Discount"
                          type="number"
                          value={value}
                          errorMessage={meta.errors[0] || ""}
                          onChange={({ target: { value } }) => handleChange(value ? +value : "")}
                        />
                      )}
                    </Field>

                    <Field name={`items[${index}].finalPrice`}>
                      {({ state: { value: finalPriceValue, meta }, handleChange }) => (
                        <TextField
                          label="Final Price"
                          type="number"
                          value={finalPriceValue}
                          errorMessage={meta.errors[0] || ""}
                          onChange={({ target }) => {
                            calculateDiscountPercentage(+target.value, value[index].price);
                            handleChange(target.value ? +target.value : "");
                          }}
                        />
                      )}
                    </Field>
                  </div>
                ))}
              </div>

              <OrderProducts
                initialValue={defaultValues.items[0]}
                value={orderProducts}
                headersLength={1}
                handleChange={setOrderProducts}
              />
            </div>
          )}
        </Field>

        <div className="flex justify-center gap-4">
          <Field name="createdAt">
            {({ state: { value }, handleChange }) => (
              <Calendar label="Created At" value={value} onChange={(value) => handleChange(value as string)} />
            )}
          </Field>

          {dialogMode === "create" && (
            <Field name="deliveredAt">
              {({ state: { value }, handleChange }) => (
                <Calendar label="Delivered At" value={value} onChange={(value) => handleChange(value as string)} />
              )}
            </Field>
          )}
        </div>
      </div>

      <DrawerFooter>
        <Button type="button" variant="ghost" onClick={handleClose}>
          Cancel
        </Button>
        <Subscribe selector={({ canSubmit }) => [canSubmit]}>
          {([canSubmit]) => (
            <Button type="submit" className="w-[60px]" disabled={!canSubmit} loading={loading}>
              Save
            </Button>
          )}
        </Subscribe>
      </DrawerFooter>
    </form>
  );
};
