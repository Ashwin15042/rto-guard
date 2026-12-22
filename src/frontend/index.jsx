import React, { useEffect, useState } from 'react';
import ForgeReconciler, {
  Box,
  Stack,
  Inline,
  Heading,
  Text,
  Button,
  ButtonGroup,
  Lozenge,
  DynamicTable,
  SectionMessage,
  Spinner,
  Tabs,
  TabList,
  Tab,
  TabPanel,
  Select,
  Textfield,
  TextArea,
  Label,
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
  ModalTitle,
  ModalTransition,
  User,
  DonutChart,
  BarChart,
  CodeBlock,
  xcss,
} from '@forge/react';
import { invoke } from '@forge/bridge';

const cardStyle = xcss({
  padding: 'space.200',
  borderColor: 'color.border',
  borderWidth: 'border.width',
  borderStyle: 'solid',
  borderRadius: 'border.radius',
  minWidth: '170px',
});

const rupees = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

const RISK_APPEARANCE = { HIGH: 'removed', MEDIUM: 'moved', LOW: 'success' };
const STATUS_APPEARANCE = { NDR: 'new', ACTION_TAKEN: 'inprogress', DELIVERED: 'success', RTO: 'removed' };
const STATUS_LABEL = { NDR: 'NDR', ACTION_TAKEN: 'Action taken', DELIVERED: 'Delivered', RTO: 'RTO' };

const StatCard = ({ label, value, hint }) => (
  <Box xcss={cardStyle}>
    <Stack space="space.050">
      <Text>{label}</Text>
      <Heading size="large">{value}</Heading>
      {hint ? <Text size="small">{hint}</Text> : null}
    </Stack>
  </Box>
);

// ---------------- Review modal ----------------

const ReviewModal = ({ shipment, languages, onClose, onChange }) => {
  const a = shipment.analysis;
  const langOptions = Object.entries(languages).map(([value, label]) => ({ value, label }));
  const [language, setLanguage] = useState(langOptions.find((o) => o.value === shipment.language) || langOptions[0]);
  const [reply, setReply] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    invoke('draftReply', { awb: shipment.awb, language: language.value }).then((r) => setReply(r.reply));
  }, [language.value]);

  const run = async (fn) => {
    setBusy(true);
    setMessage(null);
    try {
      await fn();
    } catch (e) {
      setMessage({ appearance: 'error', text: e.message || String(e) });
    }
    setBusy(false);
  };

  const approve = () =>
    run(async () => {
      const state = await invoke('approveAction', { awb: shipment.awb, language: language.value, reply, createJiraTask: true });
      onChange(state);
      if (state.jiraError) {
        setMessage({ appearance: 'warning', text: `Approved, but Jira task was not created: ${state.jiraError}` });
      } else {
        onClose(`Approved. Jira task ${state.jiraIssueKey || ''} created for ${shipment.awb}.`);
      }
    });

  const courierUpdate = (status) =>
    run(async () => {
      const state = await invoke('updateStatus', { awb: shipment.awb, status });
      onChange(state);
      onClose(`${shipment.awb} marked as ${STATUS_LABEL[status]}.`);
    });

  return (
    <Modal onClose={() => onClose()} width="large">
      <ModalHeader>
        <ModalTitle>
          Review {shipment.awb} · {shipment.customerName}
        </ModalTitle>
      </ModalHeader>
      <ModalBody>
        <Stack space="space.200">
          {message ? (
            <SectionMessage appearance={message.appearance}>
              <Text>{message.text}</Text>
            </SectionMessage>
          ) : null}

          <Inline space="space.100" alignBlock="center">
            <Lozenge appearance={STATUS_APPEARANCE[shipment.status]}>{STATUS_LABEL[shipment.status]}</Lozenge>
            <Lozenge appearance={RISK_APPEARANCE[a.risk.level]}>
              Risk {a.risk.score} · {a.risk.level}
            </Lozenge>
            {a.reasonSource === 'ai' ? <Lozenge appearance="discovery">Reason by AI</Lozenge> : null}
            {shipment.source === 'Webhook' ? <Lozenge appearance="information">Live webhook</Lozenge> : null}
            <Text>
              {shipment.courier} · {shipment.paymentMode} · {rupees(shipment.orderValue)} · {shipment.attempts} attempt(s)
            </Text>
          </Inline>

          {a.policyNote ? (
            <SectionMessage appearance="warning" title="Brand policy">
              <Text>{a.policyNote}</Text>
            </SectionMessage>
          ) : null}
          <Stack space="space.100">
            {[
              ['Courier remark', shipment.ndrRemark],
              ['Reason', a.reasonLabel],
              ['Why this risk', a.risk.factors.join(' · ')],
              ['Recommended action', a.recommendedAction],
            ].map(([label, value]) => (
              <Stack space="space.025" key={label}>
                <Text weight="bold">{label}</Text>
                <Text>{value}</Text>
              </Stack>
            ))}
          </Stack>

          {shipment.status === 'NDR' ? (
            <Stack space="space.100">
              <Label labelFor="lang">Reply language</Label>
              <Select id="lang" options={langOptions} value={language} onChange={(opt) => setLanguage(opt)} />
              <Label labelFor="reply">Customer message (edit before approving)</Label>
              <TextArea id="reply" minimumRows={6} resize="vertical" value={reply} onChange={(e) => setReply(e.target.value)} />
            </Stack>
          ) : shipment.actionTaken ? (
            <SectionMessage appearance="information" title="Action already approved">
              <Text>{shipment.actionTaken.action}</Text>
              {shipment.actionTaken.jiraIssueKey ? <Text>Jira task: {shipment.actionTaken.jiraIssueKey}</Text> : null}
              {shipment.actionTaken.approvedVia ? <Text>Approved {shipment.actionTaken.approvedVia}</Text> : null}
            </SectionMessage>
          ) : null}
        </Stack>
      </ModalBody>
      <ModalFooter>
        <ButtonGroup>
          {shipment.status === 'NDR' ? (
            <Button appearance="primary" onClick={approve} isDisabled={busy || !reply}>
              Approve & create Jira task
            </Button>
          ) : null}
          {shipment.status === 'NDR' || shipment.status === 'ACTION_TAKEN' ? (
            <>
              <Button onClick={() => courierUpdate('DELIVERED')} isDisabled={busy}>
                Mark delivered
              </Button>
              <Button appearance="warning" onClick={() => courierUpdate('RTO')} isDisabled={busy}>
                Mark returned (RTO)
              </Button>
            </>
          ) : null}
          <Button appearance="subtle" onClick={() => onClose()}>
            Close
          </Button>
        </ButtonGroup>
      </ModalFooter>
    </Modal>
  );
};

// ---------------- Tabs ----------------

const ShipmentsTab = ({ state, onReview }) => {
  const [filter, setFilter] = useState({ value: 'OPEN', label: 'Open (NDR + action taken)' });
  const [query, setQuery] = useState('');
  const filters = [
    { value: 'OPEN', label: 'Open (NDR + action taken)' },
    { value: 'HIGH', label: 'High risk only' },
    { value: 'ALL', label: 'All shipments' },
  ];
  const rows = state.shipments
    .filter((s) => {
      const q = query.trim().toLowerCase();
      if (q && ![s.awb, s.orderId, s.customerName, s.city, s.courier].join(' ').toLowerCase().includes(q)) return false;
      if (filter.value === 'ALL') return true;
      const open = s.status === 'NDR' || s.status === 'ACTION_TAKEN';
      if (filter.value === 'HIGH') return open && s.analysis.risk.level === 'HIGH';
      return open;
    })
    .sort((x, y) => y.analysis.risk.score - x.analysis.risk.score)
    .map((s) => ({
      key: s.awb,
      cells: [
        { key: 'awb', content: <Text>{s.awb}</Text> },
        { key: 'customer', content: <Text>{`${s.customerName}, ${s.city}`}</Text> },
        { key: 'courier', content: <Text>{s.courier}</Text> },
        { key: 'pay', content: <Text>{`${s.paymentMode} · ${rupees(s.orderValue)}`}</Text> },
        { key: 'reason', content: <Text>{`${s.analysis.reasonLabel}${s.analysis.reasonSource === 'ai' ? ' · AI' : ''}`}</Text> },
        {
          key: 'risk',
          content: <Lozenge appearance={RISK_APPEARANCE[s.analysis.risk.level]}>{`${s.analysis.risk.score} ${s.analysis.risk.level}`}</Lozenge>,
        },
        { key: 'status', content: <Lozenge appearance={STATUS_APPEARANCE[s.status]}>{STATUS_LABEL[s.status]}</Lozenge> },
        { key: 'act', content: <Button onClick={() => onReview(s)}>Review</Button> },
      ],
    }));

  return (
    <Stack space="space.200">
      <Inline space="space.200" shouldWrap>
        <Box xcss={xcss({ width: '320px' })}>
          <Select options={filters} value={filter} onChange={(opt) => setFilter(opt)} />
        </Box>
        <Box xcss={xcss({ width: '320px' })}>
          <Textfield placeholder="Search AWB, order, customer, city, courier" value={query} onChange={(e) => setQuery(e.target.value)} />
        </Box>
      </Inline>
      <DynamicTable
        head={{
          cells: [
            { key: 'awb', content: 'AWB' },
            { key: 'customer', content: 'Customer' },
            { key: 'courier', content: 'Courier' },
            { key: 'pay', content: 'Payment' },
            { key: 'reason', content: 'NDR reason' },
            { key: 'risk', content: 'RTO risk' },
            { key: 'status', content: 'Status' },
            { key: 'act', content: '' },
          ],
        }}
        rows={rows}
        rowsPerPage={10}
        emptyView={<Text>No shipments in this view</Text>}
      />
    </Stack>
  );
};

const DashboardTab = ({ state }) => {
  const s = state.summary;
  const reasonRows = Object.entries(s.byReason)
    .sort((a, b) => b[1] - a[1])
    .map(([reason, count]) => ({ key: reason, cells: [{ key: 'r', content: reason }, { key: 'c', content: String(count) }] }));
  const reasonData = Object.entries(s.byReason).map(([reason, count]) => ({ reason, count }));
  const courierData = Object.entries(s.byCourier).map(([courier, v]) => ({
    courier,
    rtoPercent: v.total ? Math.round((v.rto / v.total) * 100) : 0,
  }));
  const courierRows = Object.entries(s.byCourier).map(([courier, v]) => ({
    key: courier,
    cells: [
      { key: 'c', content: courier },
      { key: 't', content: String(v.total) },
      { key: 'r', content: String(v.rto) },
      { key: 'p', content: `${v.total ? Math.round((v.rto / v.total) * 100) : 0}%` },
    ],
  }));

  return (
    <Stack space="space.300">
      <Inline space="space.200" shouldWrap>
        <StatCard label="Estimated savings" value={rupees(s.estimatedSavings)} hint={`${s.recoveredOrders} orders recovered × ${rupees(s.costPerRto)} RTO cost`} />
        <StatCard label="Open NDRs" value={String(s.openNdr)} hint={`${s.highRisk} high risk`} />
        <StatCard label="Order value at risk" value={rupees(s.atRiskValue)} hint="Open NDR orders" />
        <StatCard label="Recovery rate" value={`${s.recoveryRatePercent}%`} hint="Actioned orders that got delivered" />
        <StatCard label="Returned (RTO)" value={String(s.rtoOrders)} />
      </Inline>
      <Text size="small">
        Savings are an estimate. Only orders that got delivered after an RTO Guard action are counted. Change costs in Settings.
      </Text>
      <Inline space="space.400" shouldWrap>
        <Box xcss={xcss({ width: '440px' })}>
          <DonutChart
            title="NDR reasons"
            subtitle="All shipments"
            data={reasonData}
            colorAccessor="reason"
            labelAccessor="reason"
            valueAccessor="count"
            height={300}
          />
        </Box>
        <Box xcss={xcss({ width: '440px' })}>
          <BarChart
            title="RTO % by courier"
            subtitle="Returned shipments / NDR shipments"
            data={courierData}
            xAccessor="courier"
            yAccessor="rtoPercent"
            height={300}
          />
        </Box>
      </Inline>
      <Inline space="space.400" shouldWrap>
        <Box xcss={xcss({ minWidth: '320px' })}>
          <Stack space="space.100">
            <Heading size="small">NDR reasons</Heading>
            <DynamicTable head={{ cells: [{ key: 'r', content: 'Reason' }, { key: 'c', content: 'Shipments' }] }} rows={reasonRows} />
          </Stack>
        </Box>
        <Box xcss={xcss({ minWidth: '380px' })}>
          <Stack space="space.100">
            <Heading size="small">Courier performance</Heading>
            <DynamicTable
              head={{ cells: [{ key: 'c', content: 'Courier' }, { key: 't', content: 'NDR shipments' }, { key: 'r', content: 'RTO' }, { key: 'p', content: 'RTO %' }] }}
              rows={courierRows}
            />
          </Stack>
        </Box>
      </Inline>
    </Stack>
  );
};

const AuditTab = ({ state }) => (
  <DynamicTable
    head={{ cells: [{ key: 't', content: 'Time' }, { key: 'u', content: 'By' }, { key: 'e', content: 'Event' }] }}
    rows={state.audit.map((e, i) => ({
      key: `${e.at}-${i}`,
      cells: [
        { key: 't', content: new Date(e.at).toLocaleString('en-IN') },
        { key: 'u', content: e.accountId ? <User accountId={e.accountId} /> : 'System' },
        { key: 'e', content: `${e.awb ? e.awb + ': ' : ''}${e.message}` },
      ],
    }))}
    rowsPerPage={15}
    emptyView={<Text>No activity yet</Text>}
  />
);

const ImportTab = ({ state, onChange }) => {
  const [csv, setCsv] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const run = async (mode) => {
    setBusy(true);
    setResult(null);
    try {
      const next = await invoke('importCsv', { csv, mode });
      onChange(next);
      setResult(next.importResult);
    } catch (e) {
      setResult({ added: 0, updated: 0, errors: [e.message || String(e)] });
    }
    setBusy(false);
  };
  return (
    <Box xcss={xcss({ maxWidth: '900px' })}>
      <Stack space="space.150">
        <Heading size="small">Import NDR shipments from CSV</Heading>
        <Text>
          Export your NDR list from Shiprocket, your courier panel or a spreadsheet, and paste the CSV here. Required columns: awb and
          ndrRemark. Optional: orderId, customerName, city, state, pincode, courier, paymentMode, orderValue, attempts, ndrDate, language.
        </Text>
        {result ? (
          <SectionMessage
            appearance={result.added || result.updated ? 'success' : 'warning'}
            title={`${result.added} added, ${result.updated} updated${result.aiClassified ? `, ${result.aiClassified} classified by AI` : ''}`}
          >
            {result.errors.length ? (
              <Stack space="space.050">
                {result.errors.slice(0, 10).map((e) => (
                  <Text key={e}>{e}</Text>
                ))}
              </Stack>
            ) : (
              <Text>All rows imported. Open the Shipments tab to review them.</Text>
            )}
          </SectionMessage>
        ) : null}
        <Label labelFor="csv">CSV data</Label>
        <TextArea id="csv" minimumRows={10} resize="vertical" isMonospaced value={csv} onChange={(e) => setCsv(e.target.value)} />
        <ButtonGroup>
          <Button appearance="primary" onClick={() => run('merge')} isDisabled={busy || !csv.trim()}>
            Import (add / update)
          </Button>
          <Button appearance="warning" onClick={() => run('replace')} isDisabled={busy || !csv.trim()}>
            Replace all shipments
          </Button>
          <Button appearance="subtle" onClick={() => setCsv(state.sampleCsv || '')}>
            Use sample CSV
          </Button>
        </ButtonGroup>
      </Stack>
    </Box>
  );
};

const SETTING_FIELDS = [
  ['brandName', 'Brand name (used in customer messages)'],
  ['forwardShipping', 'Average forward shipping cost (₹)'],
  ['rtoShipping', 'Average RTO / return shipping cost (₹)'],
  ['packaging', 'Packaging cost per order (₹)'],
  ['avgProductCost', 'Average product cost (₹)'],
  ['damageRatePercent', 'Returned products damaged or unsellable (%)'],
  ['maxAttempts', 'Max delivery attempts before early RTO (brand policy)'],
];

const WebhookPanel = () => {
  const [info, setInfo] = useState(null);
  const [error, setError] = useState(null);
  useEffect(() => {
    invoke('getWebhookInfo').then(setInfo).catch((e) => setError(e.message || String(e)));
  }, []);
  if (error) {
    return (
      <SectionMessage appearance="error" title="Webhook">
        <Text>{error}</Text>
      </SectionMessage>
    );
  }
  if (!info) return <Spinner />;
  const url = info.url || '<run: forge webtrigger create>';
  const sample = [
    `$body = '{"awb":"LIVE1001","orderId":"#TN-900","customerName":"Kavya M","city":"Chennai","state":"Tamil Nadu","courier":"Delhivery","paymentMode":"COD","orderValue":899,"attempts":1,"ndrRemark":"cx said bhai kal aana, phone busy"}'`,
    `Invoke-RestMethod -Method Post -Uri "${url}" -Headers @{ "x-rto-guard-token" = "${info.secret}" } -ContentType "application/json" -Body $body`,
  ].join('\n');
  return (
    <Stack space="space.150">
      <Heading size="small">Live NDR webhook</Heading>
      <Text>
        Point your Shiprocket / courier webhook or any script at this URL. Send the token in the x-rto-guard-token header (or as
        ?token=). NDR events become shipments; events with status DELIVERED or RTO update existing shipments.
      </Text>
      {info.urlError ? (
        <SectionMessage appearance="warning">
          <Text>Could not read the URL ({info.urlError}). Run "forge webtrigger create" in the app folder instead.</Text>
        </SectionMessage>
      ) : null}
      <Label labelFor="wh-url">Webhook URL</Label>
      <Textfield id="wh-url" isReadOnly value={url} />
      <Label labelFor="wh-token">Token (keep it secret)</Label>
      <Textfield id="wh-token" isReadOnly value={info.secret} />
      <Text>Test it from PowerShell:</Text>
      <CodeBlock language="powershell" text={sample} shouldWrapLongLines />
    </Stack>
  );
};

const SettingsTab = ({ state, onChange }) => {
  const [form, setForm] = useState(state.settings);
  const [saved, setSaved] = useState(false);
  const save = async () => {
    const next = await invoke('saveSettings', { settings: form });
    onChange(next);
    setSaved(true);
  };
  return (
    <Box xcss={xcss({ maxWidth: '760px' })}>
      <Stack space="space.150">
        {saved ? (
          <SectionMessage appearance="success">
            <Text>Settings saved. RTO cost per order is now {rupees(state.summary.costPerRto)}.</Text>
          </SectionMessage>
        ) : null}
        {SETTING_FIELDS.map(([key, label]) => (
          <Stack space="space.050" key={key}>
            <Label labelFor={key}>{label}</Label>
            <Textfield
              id={key}
              type={key === 'brandName' ? 'text' : 'number'}
              value={String(form[key] ?? '')}
              onChange={(e) => {
                setSaved(false);
                setForm({ ...form, [key]: e.target.value });
              }}
            />
          </Stack>
        ))}
        <Stack space="space.050">
          <Label labelFor="returnPolicy">Delivery and return policy (used by the Rovo agent)</Label>
          <TextArea
            id="returnPolicy"
            minimumRows={5}
            value={String(form.returnPolicy ?? '')}
            onChange={(e) => {
              setSaved(false);
              setForm({ ...form, returnPolicy: e.target.value });
            }}
          />
        </Stack>
        <Inline>
          <Button appearance="primary" onClick={save}>
            Save settings
          </Button>
        </Inline>
        <Box xcss={xcss({ paddingTop: 'space.300' })}>
          <WebhookPanel />
        </Box>
      </Stack>
    </Box>
  );
};

// ---------------- App ----------------

const App = () => {
  const [state, setState] = useState(null);
  const [error, setError] = useState(null);
  const [reviewing, setReviewing] = useState(null);
  const [toast, setToast] = useState(null);

  const load = () => invoke('getState').then(setState).catch((e) => setError(e.message || String(e)));
  useEffect(() => {
    load();
  }, []);

  // Live view: pick up webhook events every 15 seconds, but never while a review is open.
  useEffect(() => {
    if (reviewing) return undefined;
    const timer = setInterval(() => {
      invoke('getState').then(setState).catch(() => {});
    }, 15000);
    return () => clearInterval(timer);
  }, [reviewing]);

  const call = async (name) => {
    setError(null);
    try {
      setState(await invoke(name));
    } catch (e) {
      setError(e.message || String(e));
    }
  };

  if (!state) return error ? <SectionMessage appearance="error"><Text>{error}</Text></SectionMessage> : <Spinner size="large" />;

  const current = reviewing ? state.shipments.find((s) => s.awb === reviewing) : null;

  return (
    <Stack space="space.300">
      <Inline spread="space-between" alignBlock="center">
        <Stack space="space.050">
          <Text>Catch failed deliveries early, act with your team, and cut RTO losses.</Text>
          <Text size="small">Live: new NDRs from the webhook appear automatically (refreshes every 15 seconds).</Text>
        </Stack>
        <ButtonGroup>
          <Button appearance="subtle" onClick={() => call('getState')}>
            Refresh
          </Button>
          <Button onClick={() => call('loadDemoData')}>Load demo data</Button>
          <Button appearance="subtle" onClick={() => call('resetData')}>
            Reset
          </Button>
        </ButtonGroup>
      </Inline>

      {error ? (
        <SectionMessage appearance="error">
          <Text>{error}</Text>
        </SectionMessage>
      ) : null}
      {toast ? (
        <SectionMessage appearance="success">
          <Text>{toast}</Text>
        </SectionMessage>
      ) : null}

      {state.shipments.length === 0 ? (
        <SectionMessage appearance="information" title="No shipments yet">
          <Text>Click "Load demo data" to try RTO Guard with sample Indian D2C shipments, or import your own NDR CSV below.</Text>
        </SectionMessage>
      ) : null}
      {state.shipments.length === 0 ? (
        <ImportTab state={state} onChange={setState} />
      ) : (
        <Tabs id="rto-tabs">
          <TabList>
            <Tab>Shipments</Tab>
            <Tab>Dashboard</Tab>
            <Tab>Import CSV</Tab>
            <Tab>Audit log</Tab>
            <Tab>Settings</Tab>
          </TabList>
          <TabPanel>
            <Box xcss={xcss({ paddingTop: 'space.200', width: '100%' })}>
              <ShipmentsTab state={state} onReview={(s) => { setToast(null); setReviewing(s.awb); }} />
            </Box>
          </TabPanel>
          <TabPanel>
            <Box xcss={xcss({ paddingTop: 'space.200', width: '100%' })}>
              <DashboardTab state={state} />
            </Box>
          </TabPanel>
          <TabPanel>
            <Box xcss={xcss({ paddingTop: 'space.200', width: '100%' })}>
              <ImportTab state={state} onChange={setState} />
            </Box>
          </TabPanel>
          <TabPanel>
            <Box xcss={xcss({ paddingTop: 'space.200', width: '100%' })}>
              <AuditTab state={state} />
            </Box>
          </TabPanel>
          <TabPanel>
            <Box xcss={xcss({ paddingTop: 'space.200', width: '100%' })}>
              <SettingsTab state={state} onChange={setState} />
            </Box>
          </TabPanel>
        </Tabs>
      )}

      <ModalTransition>
        {current ? (
          <ReviewModal
            shipment={current}
            languages={state.languages}
            onChange={setState}
            onClose={(msg) => {
              setReviewing(null);
              if (msg) setToast(msg);
            }}
          />
        ) : null}
      </ModalTransition>
    </Stack>
  );
};

ForgeReconciler.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
