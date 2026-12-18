import { useRef, useState, useEffect } from "react";
import { X } from "lucide-react";
import { categories } from "../../shared";
import { api } from "../hooks/data";
export default function Editor({ item, close, done }) {
  const ref = useRef(null);
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  useEffect(() => {
    ref.current.showModal();
  }, []);
  async function submit(e) {
    e.preventDefault();
    const { key, ...fields } = Object.fromEntries(
      new FormData(e.currentTarget),
    );
    for (const name of ["price", "cost", "stockQuantity", "reorderLevel"])
      fields[name] = Number(fields[name]);
    if (fields.price < fields.cost)
      return setError("Price cannot be lower than cost.");
    setBusy(true);
    setError("");
    try {
      await api("inventory" + (item._id ? "/" + item._id : ""), {
        method: item._id ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + key,
          ...(item._id ? { "If-Unmodified-Since": item.lastUpdated } : {}),
        },
        body: JSON.stringify(fields),
      });
      done(fields.sku);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }
  return (
    <dialog
      ref={ref}
      aria-labelledby="editTitle"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
    >
      <form onSubmit={submit}>
        <div className="row">
          <h2 id="editTitle">{item._id ? "Edit" : "Add"} product</h2>
          <button
            className="icon"
            type="button"
            aria-label="Close"
            disabled={busy}
            onClick={close}
          >
            <X />
          </button>
        </div>
        <label>
          Product name
          <input
            required
            maxLength={120}
            name="productName"
            defaultValue={item.productName}
          />
        </label>
        <div className="grid grid-cols-2 gap-x-4">
          <label>
            SKU
            <input
              name="sku"
              required
              pattern="[a-zA-Z0-9][a-zA-Z0-9_\-]{0,39}"
              defaultValue={item.sku}
            />
          </label>
          <label>
            Category
            <select name="category" defaultValue={item.category}>
              {categories.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          {Object.entries({
            price: "Price ($)",
            cost: "Cost ($)",
            stockQuantity: "Stock quantity",
            reorderLevel: "Reorder level",
          }).map(([name, label], i) => (
            <label key={name}>
              {label}
              <input
                name={name}
                required
                type="number"
                step={i < 2 ? 0.01 : 1}
                min="0"
                defaultValue={item[name]}
              />
            </label>
          ))}
        </div>
        <label>
          Manager key
          <input type="password" name="key" required autoComplete="off" />
        </label>
        {error && <p role="alert">{error}</p>}
        <button className="primary w-full mt-5" disabled={busy}>
          {busy ? "Saving…" : "Save product"}
        </button>
      </form>
    </dialog>
  );
}
