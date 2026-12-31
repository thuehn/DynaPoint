```
(                         (                         
 )\ )                      )\ )                   )  
(()/(   (               ) (()/(     (          ( /(  
 /(_))  )\ )   (     ( /(  /(_)) (  )\   (     )\()) 
(_))_  (()/(   )\ )  )(_))(_))   )\((_)  )\ ) (_))/  
 |   \  )(_)) _(_/( ((_)_ | _ \ ((_)(_) _(_/( | |_   
 | |) || || || ' \))/ _` ||  _// _ \| || ' \))|  _|  
 |___/  \_, ||_||_| \__,_||_|  \___/|_||_||_|  \__|  
        |__/                                         
```

Dynamic Access Point creation with OpenWrt.

## What is DynaPoint about?

In Freifunk and similar community networks, multiple access points are often
connected to the actual router by Ethernet to provide a dedicated wireless
access network in addition to a mesh or uplink network. Static AP setups have a
practical problem: the access SSID is announced as soon as the AP interface is
up, regardless of whether internet connectivity is actually available.

Browser- or DNS-based redirect approaches to inform users about missing
connectivity have tested poorly in terms of robustness and usability. DynaPoint
instead makes the SSID itself reflect the network state:

1. The router starts in maintenance/offline mode and announces the offline AP.
2. DynaPoint periodically checks internet reachability.
3. When checks succeed, it disables the offline AP and brings up the online AP
   with a different SSID.
4. If connectivity is lost for `offline_threshold` consecutive checks, it
   switches back to the offline AP.

This ties user expectations to the SSID: the online SSID is only announced when
DynaPoint considers the connection usable.

## Features

- Dynamic online/offline `wifi-iface` switching based on UCI configuration.
- Ordered HTTP probes, with optional expected response patterns for
  **captive-portal detection**.
- Configurable interval, timeout, failure threshold, and optional hostname
  suffix for offline SSIDs.
- Optional `curl` probing with optional source interface; default probing uses
  OpenWrt's base `wget` (`uclient-fetch`).
- Procd-managed daemon with syslog logging.
- Shell implementation: no Lua runtime dependencies, no Lua libraries. Only
  OpenWrt base tools (`ash`, `uci`, `ubus`, `logger`, `wget`/`uclient-fetch`)
  are required; `uclient-fetch` is declared as a core package dependency for
  the default `wget` path, while `curl` remains optional.
- Legacy `list hosts` configurations remain supported as a compatibility
  fallback.
- Optional LuCI configuration page (`luci-app-dynapoint`).

## Installation

1. Add `src-git dynapoint https://github.com/thuehn/dynapoint.git` to your
   `feeds.conf`.
2. Run `./scripts/feeds update dynapoint`.
3. Run `./scripts/feeds install dynapoint`.
4. Run `make menuconfig` and select `dynapoint` under **Network / Wireless**.
5. Optionally install `luci-app-dynapoint` from the LuCI applications section
   for a web configuration page.
6. Build/install the package, for example
   `make package/feeds/dynapoint/dynapoint/install`.

## Wireless configuration

Tag each `wifi-iface` section with `dynapoint_rule`:

```uci
config wifi-iface 'ap_online'
	option device 'radio0'
	option network 'lan'
	option mode 'ap'
	option encryption 'none'
	option ssid 'freifunk.net'
	option dynapoint_rule 'internet'

config wifi-iface 'ap_offline'
	option device 'radio0'
	option network 'lan'
	option mode 'ap'
	option encryption 'none'
	option ssid 'freifunk_maintenance-mode'
	option dynapoint_rule '!internet'
```

- `internet`: enabled while online, disabled while offline.
- `!internet`: disabled while online, enabled after the offline threshold is
  reached.

When `add_hostname_to_ssid` is enabled, the offline AP SSID gets
`_<hostname>` appended (for example `freifunk_maintenance-mode_router`).

## Internet check configuration

The default `/etc/config/dynapoint` is:

```uci
config rule 'internet'
	option interval '60'
	option timeout '5'
	option offline_threshold '3'
	option add_hostname_to_ssid '0'
	option use_curl '0'
	option curl_interface 'eth0'

config probe 'firefox'
	option url 'http://detectportal.firefox.com/success.txt'
	option pattern 'success'

config probe 'apple'
	option url 'http://captive.apple.com/hotspot-detect.html'
	option pattern 'Success'
```

### Rule options

| Option | Default | Meaning |
|---|---|---|
| `interval` | `60` | Seconds between check cycles. |
| `timeout` | `5` | Per-probe timeout in seconds. |
| `offline_threshold` | `3` | Consecutive failed cycles while online before switching offline. |
| `add_hostname_to_ssid` | `0` | Append `_<hostname>` to offline AP SSIDs. |
| `use_curl` | `0` | Use `curl` instead of `wget` for probing. |
| `curl_interface` | — | Optional `curl --interface` value when `use_curl '1'`. |

Invalid or missing numeric options fall back to the defaults above with a
syslog warning.

### Probe sections

Each `config probe` section has:

| Option | Required | Meaning |
|---|---|---|
| `url` | yes | HTTP/HTTPS URL to fetch with GET. |
| `pattern` | no | Fixed text expected in the response body. |

Behavior:

- All probes use HTTP GET; `--spider`/HEAD is not used.
- With `pattern`: the body is downloaded and searched with a fixed-string
  match. HTTP 200 with a captive-portal login page therefore fails the check.
- Without `pattern`: the body is discarded and only a successful fetch is
  required. This cannot detect captive portals.
- Probes are tried in order; the first passing probe marks the connection
  online. If all fail, the cycle is failed.
- When any `config probe` section is present, it takes precedence over legacy
  `list hosts`.
- Section names must be valid UCI identifiers (letters, digits, underscores).
- `curl` follows up to 5 redirects and fails on HTTP errors; the default
  `wget` path uses BusyBox/`uclient-fetch` redirect handling.

Any page can be used as long as the pattern matches its final response body.
For example:

```uci
config probe 'example'
	option url 'http://example.com/'
	option pattern 'Example Domain'
```

Short, stable strings are more reliable than long HTML fragments. For captive
portal detection, plain HTTP is intentional because portals intercept HTTP;
HTTPS failures may indicate a portal but are generally reported as probe
failures rather than page-content mismatches.

### Legacy host list

Older configurations that only use `list hosts` continue to work:

```uci
config rule 'internet'
	list hosts 'http://www.example.com'
	list hosts 'http://www.google.com'
	option interval '60'
	option timeout '5'
	option offline_threshold '3'
	option add_hostname_to_ssid '0'
	option use_curl '0'
```

The legacy list is used only when no `config probe` sections exist. New
configurations should use `config probe`.

## LuCI application

`luci-app-dynapoint` is a JavaScript-based LuCI application for modern LuCI
(no Lua controller or CBI model):

- requires `luci-base` and `dynapoint`;
- appears under **Services -> DynaPoint**;
- edits `/etc/config/dynapoint` and `/etc/config/wireless` through LuCI's UCI
  JSON/RPC API;
- manages the rule options, `config probe` sections (URL and expected pattern),
  the legacy host fallback, and the `dynapoint_rule` assignment for wireless
  interfaces;
- uses the least-privilege ACL in
  `/usr/share/rpcd/acl.d/luci-app-dynapoint.json`.

Menu and ACL definitions are installed from the package `root/` tree and the
view lives at
`/www/luci-static/resources/view/dynapoint/overview.js`.

If upgrading from the previous Lua-based LuCI app, remove the old package
before installing the rewritten one to avoid stale files under
`/usr/lib/lua/luci/`.

## Runtime behavior

- The daemon runs under procd and restarts on failure (`respawn`).
- Initial state is inferred from the first `internet` AP's `disabled` flag.
- Recovery to online happens on the first successful probe; going offline
  requires `offline_threshold` consecutive failed cycles.
- Wireless changes are applied with `/sbin/wifi reload` when available,
  otherwise `ubus call network reload`.
- State transitions are logged to syslog with tag `DynaPoint`.

## Limitations

- DynaPoint checks reachability from the router itself; it does not emulate a
  LAN client and therefore cannot detect client-only DHCP, firewall forwarding,
  or NAT failures.
- The captive-portal check depends on the configured endpoint and pattern;
  changing site content or regional redirects can cause false failures.
- Actual Wi-Fi AP bring-up/down depends on the OpenWrt `wifi`/hostapd stack and
  the hardware driver. On systems without usable Wi-Fi, the daemon still
  manages UCI and can be exercised for probe logic, but no AP appears.

## License

GPL-3.0-or-later. See `LICENSE` files in the package directories.
