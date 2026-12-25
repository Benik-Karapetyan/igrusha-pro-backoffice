import { useState } from "react";

import { ConfirmDialog } from "@components";
import { useToast } from "@hooks";
import { api } from "@services";
import { useStore } from "@store";
import { getErrorMessage } from "@utils";

interface CancelOrderDialogProps {
  onSuccess: () => void;
}

export const CancelOrderDialog = ({ onSuccess }: CancelOrderDialogProps) => {
  const toast = useToast();
  const selectedCancelOrderId = useStore((s) => s.selectedCancelOrderId);
  const setSelectedCancelOrderId = useStore((s) => s.setSelectedCancelOrderId);
  const [loading, setLoading] = useState(false);

  const cancelOrder = async () => {
    try {
      setLoading(true);

      await api.patch(`/orders/${selectedCancelOrderId}/cancel/admin`);

      setSelectedCancelOrderId(null);
      toast.success("Order cancelled successfully");
      onSuccess();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  return (
    <ConfirmDialog
      open={!!selectedCancelOrderId}
      onOpenChange={() => setSelectedCancelOrderId(null)}
      title="Cancel Order"
      text="Are you sure you want to cancel this order?"
      confirmBtnVariant="critical"
      confirmBtnText="Confirm"
      loading={loading}
      onCancel={() => setSelectedCancelOrderId(null)}
      onConfirm={cancelOrder}
    />
  );
};
