
import { useState } from "react";
import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { api } from "../services/api";
import { Plus, Search, Download, WalletCards } from "lucide-react";

// Convert poisha to BDT for display
const money = (poisha = 0) =>
  `৳${(poisha / 100).toLocaleString("en-BD", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const monthName = (month) =>
  new Date(2000, month - 1).toLocaleString("en", {
    month: "short",
  });

const getInitialForm = () => ({
  member: "",
  team: "",
  amount: "",
  month: new Date().getMonth() + 1,
  year: new Date().getFullYear(),
  note: "",
});

export default function Contributions() {
  const queryClient = useQueryClient();

  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [form, setForm] = useState(getInitialForm);

  // Fetch teams
  const { data: teams = [] } = useQuery({
    queryKey: ["teams"],
    queryFn: async () => {
      const response = await api.get("/teams");
      return response.data.data;
    },
  });

  // Fetch members
  const { data: members = [] } = useQuery({
    queryKey: ["members"],
    queryFn: async () => {
      const response = await api.get("/members");
      return response.data.data;
    },
  });

  // Fetch contributions
  const {
    data: records = [],
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ["contributions"],
    queryFn: async () => {
      const response = await api.get("/contributions");
      return response.data.data;
    },
  });

  // Save a contribution
  const mutation = useMutation({
    mutationFn: async (payload) => {
      return api.post("/contributions", payload);
    },

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["contributions"],
      });

      queryClient.invalidateQueries({
        queryKey: ["dashboard"],
      });

      setOpen(false);
      setForm(getInitialForm());
    },
  });

  // Search contributions
  const filtered = records.filter((record) => {
    const searchText =
      `${record.member?.name || ""} ${record.team?.name || ""}`.toLowerCase();

    return searchText.includes(search.toLowerCase());
  });

  // Submit contribution
  const submit = (event) => {
    event.preventDefault();

    const amount = Number(form.amount);

    if (!form.team || !Number.isFinite(amount) || amount <= 0) {
      return;
    }

    // Send null instead of an empty string for an optional member.
    const payload = {
      team: form.team,
      member: form.member || null,
      amount,
      month: Number(form.month),
      year: Number(form.year),
      note: form.note.trim(),
    };

    mutation.mutate(payload);
  };

  const currentMonth = new Date().getMonth() + 1;
  const currentYear = new Date().getFullYear();

  const currentMonthTotal = records
    .filter(
      (record) =>
        record.month === currentMonth &&
        record.year === currentYear,
    )
    .reduce(
      (total, record) => total + (record.amountPoisha || 0),
      0,
    );

  return (
    <div>
      {/* Page heading */}
      <div className="page-heading">
        <div>
          <span className="section-kicker">PART A</span>
          <h1>Monthly Contributions</h1>
          <p>Track contributions across all three teams.</p>
        </div>

        <button
          className="primary-button"
          onClick={() => setOpen(true)}
        >
          <Plus size={18} />
          Add contribution
        </button>
      </div>

      {/* Summary */}
      <div className="summary-strip">
        <div>
          <span>Current month</span>
          <strong>{money(currentMonthTotal)}</strong>
        </div>

        <div>
          <span>Recorded entries</span>
          <strong>{records.length}</strong>
        </div>

        <div>
          <span>Active teams</span>
          <strong>{teams.length}</strong>
        </div>
      </div>

      {/* Contributions table */}
      <section className="panel table-panel">
        <div className="table-toolbar">
          <div className="search-box">
            <Search size={17} />

            <input
              type="text"
              placeholder="Search member or team"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <button
            className="secondary-button"
            onClick={() => window.print()}
          >
            <Download size={16} />
            Export
          </button>
        </div>

        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Member</th>
                <th>Team</th>
                <th>Month</th>
                <th>Amount</th>
                <th>Status</th>
              </tr>
            </thead>

            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan="5" className="empty">
                    Loading contributions...
                  </td>
                </tr>
              ) : isError ? (
                <tr>
                  <td colSpan="5" className="empty">
                    {error?.response?.data?.message ||
                      "Failed to load contributions."}
                  </td>
                </tr>
              ) : (
                filtered.map((record) => {
                  const memberName =
                    record.member?.name || "Team Contribution";

                  return (
                    <tr key={record._id}>
                      <td>
                        <div className="person">
                          <div className="person-avatar">
                            {memberName.slice(0, 1)}
                          </div>

                          <strong>{memberName}</strong>
                        </div>
                      </td>

                      <td>
                        <span className="team-pill">
                          {record.team?.name || "Unknown team"}
                        </span>
                      </td>

                      <td>
                        {monthName(record.month)} {record.year}
                      </td>

                      <td className="amount">
                        {money(record.amountPoisha)}
                      </td>

                      <td>
                        <span className="status paid">
                          Recorded
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}

              {!isLoading &&
                !isError &&
                filtered.length === 0 && (
                  <tr>
                    <td colSpan="5" className="empty">
                      <WalletCards size={28} />
                      <strong>No contributions found</strong>
                      <span>New records will appear here.</span>
                    </td>
                  </tr>
                )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Add contribution modal */}
      {open && (
        <div
          className="modal-backdrop"
          onMouseDown={() => setOpen(false)}
        >
          <section
            className="form-modal"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="modal-head">
              <div>
                <span className="section-kicker">NEW ENTRY</span>
                <h2>Record contribution</h2>
              </div>

              <button
                type="button"
                className="icon-button"
                onClick={() => setOpen(false)}
              >
                ×
              </button>
            </div>

            <form className="form-grid" onSubmit={submit}>
              {/* Team */}
              <label>
                Team

                <select
                  value={form.team}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      team: event.target.value,
                      member: "",
                    })
                  }
                  required
                >
                  <option value="">Select team</option>

                  {teams.map((team) => (
                    <option key={team._id} value={team._id}>
                      {team.name}
                    </option>
                  ))}
                </select>
              </label>

              {/* Optional member */}
              <label>
                Member

                <select
                  value={form.member}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      member: event.target.value,
                    })
                  }
                >
                  <option value="">Team contribution (No member)</option>

                  {members
                    .filter(
                      (member) =>
                        !form.team ||
                        (member.team?._id || member.team) === form.team,
                    )
                    .map((member) => (
                      <option key={member._id} value={member._id}>
                        {member.name}
                      </option>
                    ))}
                </select>
              </label>

              {/* Amount */}
              <label>
                Amount (BDT)

                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={form.amount}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      amount: event.target.value,
                    })
                  }
                  placeholder="Enter amount"
                  required
                />
              </label>

              {/* Month */}
              <label>
                Month

                <select
                  value={form.month}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      month: event.target.value,
                    })
                  }
                >
                  {Array.from({ length: 12 }, (_, index) => (
                    <option key={index + 1} value={index + 1}>
                      {monthName(index + 1)}
                    </option>
                  ))}
                </select>
              </label>

              {/* Year */}
              <label>
                Year

                <input
                  type="number"
                  min="2000"
                  max="2100"
                  value={form.year}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      year: event.target.value,
                    })
                  }
                  required
                />
              </label>

              {/* Notes */}
              <label className="full-field">
                Notes

                <input
                  type="text"
                  value={form.note}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      note: event.target.value,
                    })
                  }
                  placeholder="Optional note"
                />
              </label>

              {/* API error */}
              {mutation.isError && (
                <div className="form-error full-field">
                  {mutation.error?.response?.data?.message ||
                    mutation.error?.message ||
                    "Unable to save contribution."}
                </div>
              )}

              {/* Actions */}
              <div className="modal-actions full-field">
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => setOpen(false)}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="primary-button"
                  disabled={mutation.isPending}
                >
                  {mutation.isPending
                    ? "Saving..."
                    : "Save contribution"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
