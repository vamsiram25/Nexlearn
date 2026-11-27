import React, { useState, useEffect } from 'react';
import { Webhook, WebhookDelivery } from '../types';
import { api } from '../services/api';
import { Webhook as WebhookIcon, Plus, Play, Trash2, CheckCircle, XCircle, Clock } from 'lucide-react';

export const WebhooksView: React.FC = () => {
  const [webhooks, setWebhooks] = useState<Webhook[]>([]);
  const [selectedWebhook, setSelectedWebhook] = useState<Webhook | null>(null);
  const [deliveries, setDeliveries] = useState<WebhookDelivery[]>([]);
  const [url, setUrl] = useState('');
  const [events, setEvents] = useState('issue.created,issue.updated,sprint.started');
  const [showCreate, setShowCreate] = useState(false);
  const [testResult, setTestResult] = useState('');

  useEffect(() => {
    loadWebhooks();
  }, []);

  const loadWebhooks = async () => {
    try {
      const res = await api.getWebhooks();
      setWebhooks(res);
      if (res.length > 0 && !selectedWebhook) {
        selectHook(res[0]);
      }
    } catch (err) {
      console.error('Failed to load webhooks:', err);
    }
  };

  const selectHook = async (hook: Webhook) => {
    setSelectedWebhook(hook);
    try {
      const history = await api.getWebhookDeliveries(hook.id);
      setDeliveries(history);
    } catch (err) {
      console.error('Failed to load deliveries:', err);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) return;

    try {
      await api.createWebhook({ url, events });
      setUrl('');
      setShowCreate(false);
      loadWebhooks();
    } catch (err: any) {
      alert(`Failed to create webhook: ${err.message}`);
    }
  };

  const handleTest = async (hookId: string) => {
    setTestResult('Sending test event...');
    try {
      await api.testWebhook(hookId);
      setTestResult('✓ Ping delivered successfully!');
      if (selectedWebhook) selectHook(selectedWebhook);
      setTimeout(() => setTestResult(''), 3000);
    } catch (err: any) {
      setTestResult(`✗ Failed: ${err.message}`);
    }
  };

  const handleDelete = async (hookId: string) => {
    if (window.confirm('Delete this webhook endpoint?')) {
      await api.deleteWebhook(hookId);
      loadWebhooks();
      setSelectedWebhook(null);
    }
  };

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center space-x-2">
            <WebhookIcon className="w-5 h-5 text-blue-600" />
            <span>Webhooks & Integrations</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Deliver real-time HTTP POST notifications when issues change or sprints cycle.
          </p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold px-3 py-1.5 rounded-md flex items-center space-x-1.5 transition"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New Webhook</span>
        </button>
      </div>

      {testResult && (
        <div
          className={`p-3 text-xs rounded-lg ${
            testResult.startsWith('✓') ? 'bg-green-50 text-green-700' : 'bg-blue-50 text-blue-700'
          }`}
        >
          {testResult}
        </div>
      )}

      {/* Modal: Create Webhook */}
      {showCreate && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <form
            onSubmit={handleCreate}
            className="bg-white rounded-xl shadow-2xl max-w-md w-full p-5 space-y-4"
          >
            <h2 className="text-base font-bold text-slate-900">Add Webhook Endpoint</h2>
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">Payload URL</label>
              <input
                type="url"
                required
                placeholder="https://example.com/api/webhooks/jira"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                className="w-full text-xs border border-gray-300 rounded-md p-2 focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">
                Subscribed Events (comma separated)
              </label>
              <input
                type="text"
                value={events}
                onChange={(e) => setEvents(e.target.value)}
                className="w-full text-xs border border-gray-300 rounded-md p-2 focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
              <span className="text-[10px] text-gray-400">
                Options: issue.created, issue.updated, sprint.started, sprint.completed, or * for all
              </span>
            </div>
            <div className="flex items-center justify-end space-x-2 pt-2">
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="px-3 py-1.5 text-xs text-slate-600 hover:bg-gray-100 rounded-md"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 text-xs bg-blue-600 hover:bg-blue-700 text-white rounded-md font-semibold"
              >
                Register Webhook
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Grid: Webhook Endpoints & Deliveries */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Endpoints */}
        <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-xs space-y-3">
          <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
            Endpoints ({webhooks.length})
          </h3>
          <div className="space-y-2">
            {webhooks.map((hook) => (
              <div
                key={hook.id}
                onClick={() => selectHook(hook)}
                className={`p-3 rounded-lg border text-xs cursor-pointer transition ${
                  selectedWebhook?.id === hook.id
                    ? 'border-blue-500 bg-blue-50/50 shadow-xs'
                    : 'border-gray-200 hover:border-gray-300 bg-gray-50'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-mono text-slate-800 font-semibold truncate max-w-[200px]">
                    {hook.url}
                  </span>
                  <div className="flex items-center space-x-1">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleTest(hook.id);
                      }}
                      className="p-1 hover:bg-white rounded text-blue-600 transition"
                      title="Test Ping"
                    >
                      <Play className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDelete(hook.id);
                      }}
                      className="p-1 hover:bg-white rounded text-red-500 transition"
                      title="Delete"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <div className="text-[11px] text-gray-500 truncate">Events: {hook.events}</div>
                <div className="text-[10px] text-gray-400 font-mono mt-1">Secret: {hook.secret.slice(0, 14)}...</div>
              </div>
            ))}

            {webhooks.length === 0 && (
              <div className="text-center py-8 text-xs text-slate-400">
                No webhooks configured yet.
              </div>
            )}
          </div>
        </div>

        {/* Deliveries Log */}
        <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-xs space-y-3">
          <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
            Recent Delivery Logs
          </h3>
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {deliveries.map((d) => (
              <div key={d.id} className="p-2.5 rounded-lg border border-gray-200 bg-gray-50 text-xs space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-800 font-mono">{d.event}</span>
                  <span
                    className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                      d.status === 'SUCCESS' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                    }`}
                  >
                    {d.status} ({d.statusCode || 0})
                  </span>
                </div>
                <div className="text-[10px] text-gray-400 font-mono">
                  {new Date(d.createdAt).toLocaleString()}
                </div>
                {d.error && <p className="text-[11px] text-red-500 italic">{d.error}</p>}
              </div>
            ))}

            {deliveries.length === 0 && (
              <div className="text-center py-8 text-xs text-slate-400">
                Select an endpoint or trigger a test ping to see execution logs.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
