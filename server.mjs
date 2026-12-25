// Read-only MCP server for Monarch Money: accounts, net worth, investment
// holdings, transactions, budgets, and cash flow.
//
// Requires a session created by login.mjs first
// (~/.monarch-mcp/session-node.json). This server only registers the
// library's read methods — it never creates, edits, deletes, or moves
// anything in Monarch.

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { MonarchMoney } from "@hakimelek/monarchmoney";
import { z } from "zod";
import os from "node:os";
import path from "node:path";
import fs from "node:fs";

const sessionFile = path.join(os.homedir(), ".monarch-mcp", "session-node.json");

async function client() {
  if (!fs.existsSync(sessionFile)) {
    throw new Error(
      "No saved Monarch session found. Run `node login.mjs` in the " +
        "monarch-mcp-server-node directory once to log in, then retry."
    );
  }
  const mm = new MonarchMoney({ sessionFile });
  try {
    await mm.login(undefined, undefined, { useSavedSession: true, saveSession: false });
  } catch (e) {
    throw new Error(
      "Saved Monarch session is missing or expired. Run `node login.mjs` " +
        "again to re-authenticate."
    );
  }
  return mm;
}

function textResult(data) {
  return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
}

async function run(fn) {
  try {
    const mm = await client();
    return textResult(await fn(mm));
  } catch (e) {
    const message = /\b401\b/.test(e.message)
      ? "Monarch login expired. Run `node login.mjs` in a terminal to log in again."
      : e.message;
    return { content: [{ type: "text", text: `Error: ${message}` }], isError: true };
  }
}

const mcp = new McpServer({ name: "monarch", version: "1.0.0" });

mcp.registerTool(
  "list_accounts",
  {
    description:
      "List all linked Monarch accounts (bank, credit, investment, loan, etc.) with current balances, type, and institution.",
  },
  async () => run((mm) => mm.getAccounts())
);

mcp.registerTool(
  "get_institutions",
  { description: "List all financial institutions linked to the Monarch account." },
  async () => run((mm) => mm.getInstitutions())
);

mcp.registerTool(
  "get_account_holdings",
  {
    description:
      "Get investment holdings (securities, shares, value, performance) for a specific investment account. Use list_accounts to find account IDs.",
    inputSchema: { account_id: z.string().describe("Account ID from list_accounts") },
  },
  async ({ account_id }) => run((mm) => mm.getAccountHoldings(account_id))
);

mcp.registerTool(
  "get_account_history",
  {
    description:
      "Get historical daily balance data for a specific account. Use list_accounts to find account IDs.",
    inputSchema: { account_id: z.string().describe("Account ID from list_accounts") },
  },
  async ({ account_id }) => run((mm) => mm.getAccountHistory(account_id))
);

mcp.registerTool(
  "get_net_worth_history",
  {
    description: "Get aggregate net worth snapshots over time.",
    inputSchema: {
      start_date: z.string().optional().describe("YYYY-MM-DD"),
      end_date: z.string().optional().describe("YYYY-MM-DD"),
    },
  },
  async ({ start_date, end_date }) =>
    run((mm) => mm.getAggregateSnapshots({ startDate: start_date, endDate: end_date }))
);

mcp.registerTool(
  "get_recent_account_balances",
  {
    description: "Get recent daily balances for every account, useful for spotting quick trends.",
    inputSchema: { start_date: z.string().optional().describe("YYYY-MM-DD, default: last 31 days") },
  },
  async ({ start_date }) => run((mm) => mm.getRecentAccountBalances(start_date))
);

mcp.registerTool(
  "get_transactions",
  {
    description:
      "Search/list transactions with optional filters. account_ids/category_ids filter to specific accounts or categories (see list_accounts / get_transaction_categories for IDs).",
    inputSchema: {
      limit: z.number().optional().describe("default 100"),
      start_date: z.string().optional().describe("YYYY-MM-DD"),
      end_date: z.string().optional().describe("YYYY-MM-DD"),
      search: z.string().optional(),
      account_ids: z.array(z.string()).optional(),
      category_ids: z.array(z.string()).optional(),
    },
  },
  async ({ limit, start_date, end_date, search, account_ids, category_ids }) =>
    run((mm) =>
      mm.getTransactions({
        limit,
        startDate: start_date,
        endDate: end_date,
        search,
        accountIds: account_ids,
        categoryIds: category_ids,
      })
    )
);

mcp.registerTool(
  "get_transaction_categories",
  { description: "List all transaction categories and their IDs." },
  async () => run((mm) => mm.getTransactionCategories())
);

mcp.registerTool(
  "get_budgets",
  {
    description: "Get budget vs. actual spend by category for a date range.",
    inputSchema: {
      start_date: z.string().optional().describe("YYYY-MM-DD"),
      end_date: z.string().optional().describe("YYYY-MM-DD"),
    },
  },
  async ({ start_date, end_date }) => run((mm) => mm.getBudgets(start_date, end_date))
);

mcp.registerTool(
  "get_cashflow_summary",
  {
    description: "Get income vs. expense cash flow summary for a date range.",
    inputSchema: {
      start_date: z.string().optional().describe("YYYY-MM-DD"),
      end_date: z.string().optional().describe("YYYY-MM-DD"),
    },
  },
  async ({ start_date, end_date }) =>
    run((mm) => mm.getCashflowSummary({ startDate: start_date, endDate: end_date }))
);

mcp.registerTool(
  "get_recurring_transactions",
  {
    description: "List recurring transactions (subscriptions, bills, income) detected by Monarch.",
    inputSchema: {
      start_date: z.string().optional().describe("YYYY-MM-DD"),
      end_date: z.string().optional().describe("YYYY-MM-DD"),
    },
  },
  async ({ start_date, end_date }) => run((mm) => mm.getRecurringTransactions(start_date, end_date))
);

const transport = new StdioServerTransport();
await mcp.connect(transport);
