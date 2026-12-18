import { useEffect, useState, lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import {
  LayoutDashboard,
  Boxes,
  Download,
  Plus,
  RefreshCw,
  Layers,
} from "lucide-react";
import "@fontsource-variable/inter";
import "./style.css";
import { api, useData, useDebounced } from "./hooks/data";
import Grid from "./components/Grid";
import Editor from "./components/Editor";
const Overview = lazy(() => import("./components/Overview"));
import { pageSize } from "../shared";
const defaults = {
  page: 1,
  sort: "sku",
  category: "",
  minPrice: "",
  maxPrice: "",
  stockBelow: "",
};
function App() {
  const [inventory, show] = useState(false),
    [filters, set] = useState(defaults),
    [search, type] = useState("");
  const [tick, refresh] = useState(0),
    [editor, edit] = useState(null),
    [exporting, download] = useState(false),
    [note, notify] = useState("");
  const text = useDebounced(search);
  const [applied, apply] = useState("");
  useEffect(() => {
    if (text !== applied) {
      apply(text);
      set((prev) => ({ ...prev, page: 1 }));
    }
  }, [text, applied]);
  const pending = applied !== search;
  const query = new URLSearchParams(
    Object.entries({
      ...filters,
      search: applied.trim(),
      limit: pageSize,
    }).filter(([, v]) => v !== ""),
  );
  const analytics = useData("analytics", tick);
  const result = useData("inventory?" + query, tick);
  useEffect(() => {
    const id = setInterval(() => {
      if (!document.hidden) refresh((n) => n + 1);
    }, 30000);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    if (!note) return;
    const id = setTimeout(() => notify(""), 5000);
    return () => clearTimeout(id);
  }, [note]);
  const change = (patch) => set((prev) => ({ ...prev, page: 1, ...patch }));
  function reset(patch = {}, s = "") {
    type(s);
    set({ ...defaults, ...patch });
  }
  function navigate(view) {
    show(view);
    window.scrollTo(0, 0);
  }
  function drill(patch, s) {
    reset(patch, s);
    navigate(true);
  }
  async function csv() {
    download(true);
    try {
      query.delete("page");
      query.delete("limit");
      const blob = await api("inventory/export?" + query, {}, true);
      const url = URL.createObjectURL(blob),
        a = document.createElement("a");
      a.href = url;
      a.download = "aura-inventory.csv";
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
      notify("CSV downloaded · all matching products");
    } catch (e) {
      notify("Export failed. " + e.message);
    } finally {
      download(false);
    }
  }
  const busy = analytics.loading || result.loading;
  return (
    <>
      <header>
        <div className="shell bar">
          <div className="brand">
            <span>
              <Layers size={22} strokeWidth={2.4} />
            </span>
            Aura Engine
          </div>
          <nav>
            {["Overview", "Inventory"].map((label, i) => (
              <button
                key={label}
                aria-current={inventory === !!i ? "page" : undefined}
                onClick={() => navigate(!!i)}
              >
                {i ? <Boxes size={17} /> : <LayoutDashboard size={17} />}
                {label}
              </button>
            ))}
          </nav>
          <div className="status">
            <i className={analytics.error ? "offline" : ""} />
            {analytics.error
              ? "Disconnected"
              : analytics.data
                ? "Demo data"
                : "Connecting"}
          </div>
          <button
            className="icon"
            aria-label="Refresh data"
            disabled={busy}
            onClick={() => refresh(tick + 1)}
          >
            <RefreshCw size={18} className={busy ? "animate-spin" : ""} />
          </button>
          <span className="avatar">AE</span>
        </div>
      </header>
      <main className="shell">
        <div className="row heading">
          <div>
            <h1>{inventory ? "Inventory" : "Inventory overview"}</h1>
            <p>
              {analytics.data
                ? "Last updated " +
                  new Date(analytics.data.asOf).toLocaleTimeString("en-US", {
                    hour: "numeric",
                    minute: "2-digit",
                    second: "2-digit",
                  })
                : "Inventory operations"}{" "}
              · USD
            </p>
          </div>
          <div className="flex gap-3">
            <button
              className="outlineBtn"
              onClick={csv}
              disabled={
                pending ||
                exporting ||
                !result.data?.totalRecords ||
                !!result.error ||
                result.loading
              }
            >
              <Download size={17} />
              {exporting ? "Exporting…" : "Export CSV"}
            </button>
            <button className="primary" onClick={() => edit({})}>
              <Plus size={18} />
              Add product
            </button>
          </div>
        </div>
        {analytics.error && (
          <div role="alert">
            {analytics.error}{" "}
            <button className="link" onClick={() => refresh(tick + 1)}>
              Retry
            </button>
          </div>
        )}
        {!inventory &&
          (analytics.data ? (
            <Suspense fallback={<div role="status">Loading charts…</div>}>
              <Overview
                data={analytics.data}
                onCategory={(category) => drill({ category })}
                onRisk={() => drill({ sort: "stockQuantity" })}
                onProduct={(sku) => drill({}, sku)}
              />
            </Suspense>
          ) : analytics.loading ? (
            <div className="panel p-8 animate-pulse" role="status">
              Calculating portfolio totals…
            </div>
          ) : null)}
        <Grid
          {...{ result, filters, change, edit, search, pending }}
          setSearch={type}
          reset={() => reset()}
        />
      </main>
      {editor && (
        <Editor
          item={editor}
          close={() => edit(null)}
          done={(sku) => {
            edit(null);
            refresh(tick + 1);
            notify(sku + " saved");
            drill({}, sku);
          }}
        />
      )}
      {note && (
        <div className="toast" role="status">
          {note}
        </div>
      )}
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
