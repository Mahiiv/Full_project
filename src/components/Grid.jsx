import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Search,
  SlidersHorizontal,
  Package,
  Headphones,
  Armchair,
  Shirt,
  House,
  Dumbbell,
  BriefcaseBusiness,
} from "lucide-react";
import { categories, pageSize } from "../../shared";
import { num, usd } from "../hooks/data";
const icons = [Headphones, Armchair, Shirt, House, Dumbbell, BriefcaseBusiness];
const columns = {
  productName: "Product",
  sku: "SKU",
  category: "Category",
  price: "Price",
  stockQuantity: "Stock",
  reorderLevel: "Reorder at",
  lastUpdated: "Updated",
};
export default function Grid({
  result,
  filters,
  change,
  reset,
  edit,
  search,
  setSearch,
  pending,
}) {
  const { data, loading, error } = result;
  const { page, sort } = filters;
  const total = data?.totalPages || 1;
  const first = Math.max(1, Math.min(page - 2, total - 4));
  const busy = loading || pending;
  return (
    <section className="panel gridBox" aria-label="Inventory">
      <div className="gridTop">
        <h2>
          Inventory{" "}
          <span className="count">{data ? num(data.totalRecords) : "…"}</span>
        </h2>
        <div className="search">
          <Search size={17} />
          <input
            type="search"
            aria-label="Search inventory"
            placeholder="Search products or SKU…"
            maxLength={80}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          aria-label="Category"
          value={filters.category}
          onChange={(e) => change({ category: e.target.value })}
        >
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <details>
          <summary>
            <SlidersHorizontal size={16} />
            Filters
            {filters.stockBelow || filters.minPrice || filters.maxPrice
              ? " •"
              : ""}
          </summary>
          <div className="popover panel">
            <label>
              Stock{" "}
              {filters.stockBelow ? "below " + filters.stockBelow : "· Any"}
              <input
                type="range"
                min="1"
                max="501"
                value={filters.stockBelow || 501}
                onChange={(e) =>
                  change({
                    stockBelow: e.target.value === "501" ? "" : e.target.value,
                  })
                }
              />
            </label>
            <div className="flex gap-3">
              {["minPrice", "maxPrice"].map((k, i) => (
                <label key={k}>
                  {i ? "Max" : "Min"} price ($)
                  <input
                    type="number"
                    step=".01"
                    min="0"
                    placeholder={i ? "Any" : "0"}
                    value={filters[k]}
                    onChange={(e) => change({ [k]: e.target.value })}
                  />
                </label>
              ))}
            </div>
            <div className="row mt-4">
              <button className="link" onClick={reset}>
                Reset all
              </button>
              <button
                className="primary"
                onClick={(e) =>
                  (e.currentTarget.closest("details").open = false)
                }
              >
                Done
              </button>
            </div>
          </div>
        </details>
      </div>
      {(filters.stockBelow ||
        filters.minPrice ||
        filters.maxPrice ||
        filters.category ||
        search) && (
        <div className="filters">
          {[
            filters.stockBelow && "Stock < " + filters.stockBelow,
            filters.minPrice && "From $" + filters.minPrice,
            filters.maxPrice && "Up to $" + filters.maxPrice,
          ]
            .filter(Boolean)
            .join(" · ")}{" "}
          <button className="link" onClick={reset}>
            Clear filters
          </button>
        </div>
      )}
      {busy && (
        <div className="progress" role="status">
          <span className="sr-only">Loading inventory</span>
        </div>
      )}
      {error ? (
        <p role="alert">{error}</p>
      ) : (
        <>
          <div
            className="overflow-auto max-h-[580px]"
            key={page + sort}
            tabIndex={0}
            role="region"
            aria-label="Product table"
            aria-busy={busy}
          >
            <table>
              <thead>
                <tr>
                  {Object.entries(columns).map(([k, label]) => {
                    const active = sort.replace("-", "") === k,
                      desc = sort.startsWith("-");
                    const Icon = active
                      ? desc
                        ? ArrowDown
                        : ArrowUp
                      : ArrowUpDown;
                    return (
                      <th
                        key={k}
                        aria-sort={
                          active ? (desc ? "descending" : "ascending") : "none"
                        }
                      >
                        <button
                          onClick={() =>
                            change({ sort: active && desc ? k : "-" + k })
                          }
                        >
                          {label}
                          <Icon size={13} />
                        </button>
                      </th>
                    );
                  })}
                  <th>
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {data?.items.map((p) => {
                  const Icon = icons[categories.indexOf(p.category)] || Package;
                  return (
                    <tr key={p._id}>
                      <td>
                        <button className="product" onClick={() => edit(p)}>
                          <span>
                            <Icon size={16} />
                          </span>
                          {p.productName}
                        </button>
                      </td>
                      <td>{p.sku}</td>
                      <td>{p.category}</td>
                      <td>{usd(p.price)}</td>
                      <td>
                        <span
                          className={
                            "pill " +
                            (!p.stockQuantity
                              ? "empty"
                              : p.stockQuantity <= p.reorderLevel
                                ? "low"
                                : "ok")
                          }
                        >
                          {num(p.stockQuantity)}{" "}
                          {!p.stockQuantity
                            ? "· Out"
                            : p.stockQuantity <= p.reorderLevel
                              ? "· Low"
                              : ""}
                        </span>
                      </td>
                      <td>{p.reorderLevel}</td>
                      <td>
                        {new Date(p.lastUpdated).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}
                      </td>
                      <td>
                        <button
                          className="icon"
                          aria-label={"Edit " + p.sku}
                          onClick={() => edit(p)}
                        >
                          <Pencil size={15} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {!busy && !data?.items.length && (
              <div className="p-8 text-center">
                No data found.{" "}
                <button className="link" onClick={reset}>
                  Reset filters
                </button>
              </div>
            )}
          </div>
          <div className="row paging">
            <span>
              {data?.items.length
                ? num((page - 1) * pageSize + 1) +
                  "–" +
                  num((page - 1) * pageSize + data.items.length)
                : "0"}{" "}
              of {num(data?.totalRecords || 0)} products
            </span>
            <div className="flex gap-1">
              <button
                aria-label="Previous page"
                disabled={page === 1 || busy}
                onClick={() => change({ page: page - 1 })}
              >
                <ChevronLeft size={16} />
              </button>
              {Array.from(
                { length: Math.min(5, total) },
                (_, i) => i + first,
              ).map((n) => (
                <button
                  key={n}
                  aria-current={n === page ? "page" : undefined}
                  disabled={busy}
                  onClick={() => change({ page: n })}
                >
                  {n}
                </button>
              ))}
              <button
                aria-label="Next page"
                disabled={!data?.hasNextPage || busy}
                onClick={() => change({ page: page + 1 })}
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
