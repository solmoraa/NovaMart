# API and MCP for NovaMart

FastAPI supplies the NovaMart USD catalog and a session-scoped demonstration cart. `mcp_server.py` exposes catalog, cart, and support tools over Streamable HTTP. See the [main README](../README.md) for setup and MCP registration.

The case sources do not include live inventory. The API seeds 25 units per product only so the demonstration cart can validate quantities. It flags that value with `stock_is_demo` / `is_demo`; do not present it as real availability.

Order lookups call the NovaMart partner-training endpoint by default. The result is filtered to remove shipping addresses. Identity verification and address changes remain in the existing ElevenLabs webhook flow; the MCP server does not expose an address-change tool.

Cart and checkout data are in memory. Checkout only validates and summarizes a demo cart; it does not collect payment information, process payments, or create a real order.
