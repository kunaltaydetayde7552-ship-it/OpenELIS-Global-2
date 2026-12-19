import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { waitFor } from "@testing-library/dom";
import "@testing-library/jest-dom";
import { IntlProvider } from "react-intl";
import { MemoryRouter } from "react-router-dom";
import { QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import messages from "../../../languages/en.json";
import {
  ConfigurationContext,
  NotificationContext,
} from "../../layout/Layout";
import { createQueryClient } from "../../utils/queryClient";
import {
  fetchFromOpenElisServer,
  getFromOpenElisServer,
} from "../../utils/Utils";
import DictionaryManagement from "./DictionaryManagement";
import ExternalConnectionMenu from "../externalConnections/ExternalConnectionMenu";

vi.mock("../../utils/Utils", async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    fetchFromOpenElisServer: vi.fn(),
    getFromOpenElisServer: vi.fn(),
  };
});

const response = {
  menuList: [],
  fromRecordCount: 1,
  toRecordCount: 0,
  totalRecordCount: 0,
};

const renderDictionary = () =>
  render(
    <MemoryRouter>
      <ConfigurationContext.Provider
        value={{ configurationProperties: {}, reloadConfiguration: vi.fn() }}
      >
        <NotificationContext.Provider value={{ notificationVisible: false }}>
          <IntlProvider locale="en" messages={messages}>
            <DictionaryManagement />
          </IntlProvider>
        </NotificationContext.Provider>
      </ConfigurationContext.Provider>
    </MemoryRouter>,
  );

const renderExternalConnections = () =>
  render(
    <MemoryRouter>
      <IntlProvider locale="en" messages={messages}>
        <QueryClientProvider client={createQueryClient()}>
          <NotificationContext.Provider value={{ notificationVisible: false }}>
            <ExternalConnectionMenu />
          </NotificationContext.Provider>
        </QueryClientProvider>
      </IntlProvider>
    </MemoryRouter>,
  );

describe("search query encoding", () => {
  beforeEach(() => {
    getFromOpenElisServer.mockReset();
    fetchFromOpenElisServer.mockReset();
    getFromOpenElisServer.mockImplementation((url, callback) => {
      if (url === "/rest/dictionary-categories") return callback([]);
      callback(response);
    });
    fetchFromOpenElisServer.mockResolvedValue(response);
  });

  it("encodes dictionary search terms without changing ordinary terms", async () => {
    renderDictionary();
    const search = screen.getByRole("searchbox");

    fireEvent.change(search, { target: { value: "Entry" } });
    await waitFor(() =>
      expect(getFromOpenElisServer).toHaveBeenCalledWith(
        "/rest/SearchDictionaryMenu?search=Y&startingRecNo=1&searchString=Entry",
        expect.any(Function),
      ),
    );

    fireEvent.change(search, { target: { value: "A&B# +%" } });
    await waitFor(() =>
      expect(getFromOpenElisServer).toHaveBeenCalledWith(
        "/rest/SearchDictionaryMenu?search=Y&startingRecNo=1&searchString=A%26B%23%20%2B%25",
        expect.any(Function),
      ),
    );
  });

  it("encodes external connection search terms without changing ordinary terms", async () => {
    renderExternalConnections();
    const search = screen.getByRole("searchbox");

    fireEvent.change(search, { target: { value: "Entry" } });
    await waitFor(() =>
      expect(fetchFromOpenElisServer).toHaveBeenCalledWith(
        "/rest/SearchExternalConnectionMenu?search=Y&startingRecNo=1&searchString=Entry",
        expect.anything(),
      ),
    );

    fireEvent.change(search, { target: { value: "A&B# +%" } });
    await waitFor(() =>
      expect(fetchFromOpenElisServer).toHaveBeenCalledWith(
        "/rest/SearchExternalConnectionMenu?search=Y&startingRecNo=1&searchString=A%26B%23%20%2B%25",
        expect.anything(),
      ),
    );
  });
});
