import { useState, useContext } from "react";
import { Modal, TextArea, InlineNotification } from "@carbon/react";
import { FormattedMessage, useIntl } from "react-intl";
import { NotificationContext } from "../layout/Layout";
import { putToOpenElisServerFullResponse } from "../utils/Utils";

const MarkAsLostModal = ({ open, onClose, sample, onSuccess }) => {
  const intl = useIntl();
  const { addNotification } = useContext(NotificationContext);

  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async () => {
    if (!reason.trim()) {
      setError(intl.formatMessage({ id: "shipment.error.reasonRequired" }));
      return;
    }

    const referralIds = [
      ...new Set(
        (sample?.referralTests || [])
          .map((referralTest) => referralTest.referralId)
          .filter(Boolean),
      ),
    ];
    if (referralIds.length === 0) {
      setError(intl.formatMessage({ id: "shipment.error.noReferralId" }));
      return;
    }

    setSubmitting(true);
    setError(null);

    const payload = JSON.stringify({ reason: reason.trim() });

    try {
      // Each referral is updated independently; stop and report on the first failure.
      for (const referralId of referralIds) {
        const response = await new Promise((resolve) => {
          putToOpenElisServerFullResponse(
            `/rest/unassigned-sample/${referralId}/mark-lost`,
            payload,
            async (serverResponse) => {
              if (serverResponse?.ok) {
                resolve({ ok: true });
                return;
              }

              let errorText = "";
              if (serverResponse) {
                try {
                  errorText = await serverResponse.text();
                } catch {
                  errorText = "";
                }
              }
              resolve({ ok: false, errorText });
            },
          );
        });

        if (!response.ok) {
          const errorMessage =
            response.errorText ||
            intl.formatMessage({ id: "shipment.error.markAsLost" });
          setError(errorMessage);
          addNotification({
            kind: "error",
            title: intl.formatMessage({ id: "notification.error" }),
            message: errorMessage,
          });
          return;
        }
      }

      addNotification({
        kind: "success",
        title: intl.formatMessage({ id: "notification.success" }),
        message: intl.formatMessage({
          id: "shipment.notification.sampleMarkedAsLost",
        }),
      });

      if (onSuccess) {
        onSuccess();
      }
      onClose();
    } catch {
      const errorMessage = intl.formatMessage({
        id: "shipment.error.markAsLost",
      });
      setError(errorMessage);
      addNotification({
        kind: "error",
        title: intl.formatMessage({ id: "notification.error" }),
        message: errorMessage,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const referralTests = sample?.referralTests || [];
  const destinationOrganizations = referralTests
    .map((referralTest) => referralTest.organizationName)
    .filter(Boolean)
    .join(", ");
  const referralTestNames = referralTests
    .map((referralTest) => referralTest.testName)
    .filter(Boolean)
    .join(", ");

  return (
    <Modal
      open={open}
      onRequestClose={onClose}
      onRequestSubmit={handleSubmit}
      modalHeading={intl.formatMessage({
        id: "shipment.modal.markAsLost.title",
      })}
      primaryButtonText={intl.formatMessage({
        id: "shipment.action.markAsLost",
      })}
      secondaryButtonText={intl.formatMessage({ id: "label.cancel" })}
      primaryButtonDisabled={submitting || !reason.trim()}
      danger
    >
      {error && (
        <InlineNotification
          kind="error"
          title={intl.formatMessage({ id: "notification.error" })}
          subtitle={error}
          lowContrast
          hideCloseButton
        />
      )}

      <div style={{ marginBottom: "1rem" }}>
        <p>
          <strong>
            <FormattedMessage id="sample.label.accessionNumber" />:
          </strong>{" "}
          {sample?.accessionNumber}
        </p>
        <p>
          <strong>
            <FormattedMessage id="shipment.label.destination" />:
          </strong>{" "}
          {destinationOrganizations || sample?.destinationFacilityName || "-"}
        </p>
        <p>
          <strong>
            <FormattedMessage id="shipment.label.referralTest" />:
          </strong>{" "}
          {referralTestNames || sample?.referralTestName || "-"}
        </p>
      </div>

      <InlineNotification
        kind="warning"
        title={intl.formatMessage({
          id: "shipment.modal.markAsLost.warning.title",
        })}
        subtitle={intl.formatMessage({
          id: "shipment.modal.markAsLost.warning.message",
        })}
        lowContrast
        hideCloseButton
      />

      <TextArea
        id="lost-reason"
        labelText={intl.formatMessage({
          id: "shipment.modal.markAsLost.reason",
        })}
        placeholder={intl.formatMessage({
          id: "shipment.modal.markAsLost.reasonPlaceholder",
        })}
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        disabled={submitting}
        rows={4}
        required
      />
    </Modal>
  );
};

export default MarkAsLostModal;
