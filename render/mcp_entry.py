"""Run the existing NovaMart MCP service on the private loopback port."""

import mcp_server as server


server.mcp.run(
    transport="streamable-http",
    host="127.0.0.1",
    port=8001,
    transport_security=server.TransportSecuritySettings(
        enable_dns_rebinding_protection=True,
        allowed_hosts=["127.0.0.1:*", "localhost:*"],
        allowed_origins=[],
    ),
)
