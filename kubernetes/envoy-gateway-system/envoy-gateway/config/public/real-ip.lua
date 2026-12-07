-- envoy resolves the client from x-forwarded-for (trusting the cloudflare cidrs in
-- client-policy) before http filters run, so this is the real client, not the edge.
-- earlyRequestHeaders run before that detection and only see the cloudflare edge
function envoy_on_request(request_handle)
  local address = request_handle:streamInfo():downstreamRemoteAddress()
  local ip = string.match(address, "^%[(.+)%]:%d+$") or string.match(address, "^(.+):%d+$") or address
  request_handle:headers():replace("x-real-ip", ip)
end
