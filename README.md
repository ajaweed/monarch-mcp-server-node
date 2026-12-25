# Monarch MCP Server (Node)

A read-only [MCP](https://modelcontextprotocol.io) server that lets Claude look up your Monarch Money
accounts, transactions, budgets and cash flow. It only registers read methods, so it can't create, edit,
delete or move anything in Monarch.

Unofficial: not affiliated with Monarch. It uses the community
[`@hakimelek/monarchmoney`](https://www.npmjs.com/package/@hakimelek/monarchmoney) library.

## Setup

Needs Node 18 or newer.

```sh
npm ci
node login.mjs   # run in a real terminal; handles email codes and MFA
claude mcp add --scope user monarch -- node "$(pwd)/server.mjs"
```

If tools report an expired session, run `node login.mjs` again.

## Tools

| Tool | Returns |
|---|---|
| `list_accounts` | Linked accounts with balances |
| `get_institutions` | Linked institutions |
| `get_account_holdings` | Holdings in an investment account |
| `get_account_history` | Balance history for an account |
| `get_net_worth_history` | Net worth over time |
| `get_recent_account_balances` | Recent daily balances |
| `get_transactions` | Transactions, with filters |
| `get_transaction_categories` | Categories and their IDs |
| `get_budgets` | Budget vs. actual |
| `get_cashflow_summary` | Income vs. expenses |
| `get_recurring_transactions` | Subscriptions, bills and income |

## Privacy

The login session is saved to `~/.monarch-mcp/session-node.json`, outside this folder. Treat it like a
password and never commit it. Data the tools return is sent to the AI client you connect.

## License

[MIT](LICENSE)
