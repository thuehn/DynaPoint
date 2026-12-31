'use strict';
'require view';
'require form';
'require uci';

return view.extend({
	render: function() {
		var m, s, o;

		m = new form.Map('dynapoint', _('DynaPoint'), _('Dynamic Access Point Manager'));
		m.chain('wireless');

		s = m.section(form.NamedSection, 'internet', 'rule', _('Configuration'), _('Check Internet connectivity via HTTP content download'));

		o = s.option(form.DynamicList, 'hosts', _('Legacy host addresses'), _('Legacy host fallback (used only when no probes are configured)'));
		o.datatype = 'string';

		o = s.option(form.Value, 'interval', _('Test-run interval'), _('Time interval in seconds to re-start a new test run'));
		o.datatype = 'uinteger';
		o.default = '60';

		o = s.option(form.Value, 'timeout', _('Probe timeout'), _('Timeout in seconds for each HTTP probe'));
		o.datatype = 'uinteger';
		o.default = '5';

		o = s.option(form.Value, 'offline_threshold', _('Switch_to_offline threshold'), _('Failure counter after how many failed download attempts, the state is considered as offline'));
		o.datatype = 'uinteger';
		o.default = '3';

		o = s.option(form.Flag, 'add_hostname_to_ssid', _('Append hostname to ssid'), _('Append the router\'s hostname to the SSID when connectivity check fails'));
		o.rmempty = false;
		o.default = '0';

		o = s.option(form.Flag, 'use_curl', _('Use curl'), _('Use curl instead of wget for testing the connectivity.'));
		o.rmempty = false;
		o.default = '0';

		o = s.option(form.Value, 'curl_interface', _('Used interface'), _('Which interface should curl use. (Use ifconfig to find out)'));
		o.datatype = 'string';
		o.placeholder = 'eth0';
		o.depends('use_curl', '1');

		s = m.section(form.TypedSection, 'probe', _('Probes'), _('HTTP probes with expected response content. Probes take precedence over legacy host addresses.'));
		s.anonymous = true;
		s.addremove = true;

		o = s.option(form.Value, 'url', _('URL'));
		o.datatype = 'string';
		o.rmempty = false;

		o = s.option(form.Value, 'pattern', _('Expected pattern'), _('Fixed text expected in the HTTP response body (detects captive portals)'));
		o.datatype = 'string';

		s = m.section(form.TableSection, 'wifi-iface', _('Wireless interfaces'), _('List of Wireless Virtual Interfaces (wVIF)'));
		s.uciconfig = 'wireless';
		s.anonymous = true;
		s.addremove = false;

		o = s.option(form.DummyValue, 'disabled', _('WiFi Status'));
		o.cfgvalue = function(section_id) {
			var val = uci.get('wireless', section_id, 'disabled');
			if (val == '1')
				return _('Disabled');
			if (val == null || val == '0')
				return _('Enabled');
			return val;
		};

		o = s.option(form.DummyValue, 'device', _('Device'));
		o.cfgvalue = function(section_id) {
			var dev = uci.get('wireless', section_id, 'device');
			if (!dev)
				return null;
			var band = uci.get('wireless', dev, 'band') || uci.get('wireless', dev, 'hwmode');
			return band ? dev + ' (' + band + ')' : dev;
		};

		o = s.option(form.DummyValue, 'mode', _('Mode'));
		o.cfgvalue = function(section_id) {
			return uci.get('wireless', section_id, 'mode') || null;
		};

		o = s.option(form.DummyValue, 'ssid', _('SSID'));
		o.cfgvalue = function(section_id) {
			return uci.get('wireless', section_id, 'ssid') || null;
		};

		o = s.option(form.ListValue, 'dynapoint_rule', _('Activate this wVIF if status is:'));
		o.value('', _('Not used by DynaPoint'));
		o.value('internet', _('Online'));
		o.value('!internet', _('Offline'));
		o.default = '';
		o.rmempty = true;

		return m.render();
	}
});
