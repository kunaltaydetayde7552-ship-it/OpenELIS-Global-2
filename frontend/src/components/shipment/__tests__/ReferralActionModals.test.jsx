import React from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom";
import { IntlProvider } from "react-intl";
import { beforeEach, describe, expect, it, vi } from "vitest";
import messages from "../../../languages/en.json";
import { NotificationContext } from "../../layout/Layout";
import { putToOpenElisServerFullResponse } from "../../utils/Utils";
import CancelReferralModal from "../CancelReferralModal";
import MarkAsLostModal from "../MarkAsLostModal";

vi.mock("../../utils/Utils", async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, putToOpenElisServerFullResponse: vi.fn() };
});

const addNotification = vi.fn();
const sample = {
  accessionNumber: "ACC-5625",
  referralTests: [
    {
      referralId: "ref-1",
      testName: "HIV Viral Load",
      organizationName: "Central Lab",
    },
    {
      referralId: "ref-2",
      testName: "CD4 Count",
      organizationName: "Regional Lab",
    },
  ],
};

const renderModal = (ModalComponent, props = {}) =>
  render(
    <NotificationContext.Provider value={{ addNotification }}>
      <IntlProvider locale="en" messages={messages}>
        <ModalComponent
          open
          onClose={vi.fn()}
          onSuccess={vi.fn()}
          sample={sample}
          {...props}
        />
      </IntlProvider>
    </NotificationContext.Provider>,
  );

describe("shipment referral action modals", () => {
  beforeEach(() => {
    addNotification.mockReset();
    putToOpenElisServerFullResponse.mockReset();
    putToOpenElisServerFullResponse.mockImplementation(
      (_url, _body, callback) => callback({ ok: true }),
    );
  });

  it("marks every referral lost in order and shows current referral details", async () => {
    renderModal(MarkAsLostModal);

    expect(screen.getByText("Central Lab, Regional Lab")).toBeInTheDocument();
    expect(screen.getByText("HIV Viral Load, CD4 Count")).toBeInTheDocument();

    await userEvent.type(
      screen.getByLabelText("Reason for marking as lost"),
      "Courier reported loss",
    );
    await userEvent.click(screen.getByRole("button", { name: /Mark as Lost/ }));

    expect(putToOpenElisServerFullResponse).toHaveBeenNthCalledWith(
      1,
      "/rest/unassigned-sample/ref-1/mark-lost",
      JSON.stringify({ reason: "Courier reported loss" }),
      expect.any(Function),
    );
    expect(putToOpenElisServerFullResponse).toHaveBeenNthCalledWith(
      2,
      "/rest/unassigned-sample/ref-2/mark-lost",
      JSON.stringify({ reason: "Courier reported loss" }),
      expect.any(Function),
    );
  });

  it("cancels every referral in order", async () => {
    renderModal(CancelReferralModal);

    await userEvent.type(
      screen.getByLabelText("Reason for cancellation"),
      "Duplicate request",
    );
    await userEvent.click(
      screen.getByRole("button", { name: /Cancel Referral/ }),
    );

    expect(putToOpenElisServerFullResponse).toHaveBeenNthCalledWith(
      1,
      "/rest/unassigned-sample/ref-1/cancel",
      JSON.stringify({ reason: "Duplicate request" }),
      expect.any(Function),
    );
    expect(putToOpenElisServerFullResponse).toHaveBeenNthCalledWith(
      2,
      "/rest/unassigned-sample/ref-2/cancel",
      JSON.stringify({ reason: "Duplicate request" }),
      expect.any(Function),
    );
  });
});
