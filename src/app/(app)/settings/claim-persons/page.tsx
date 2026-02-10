import { supabaseServer } from "@/lib/supabaseServer";

type Person = {
  id: string;
  person_name: string;
  is_active: boolean;
};

export default async function ClaimPersonsPage() {
  const supabase = supabaseServer();

  const { data: persons } = await supabase
    .from("claim_persons")
    .select("*")
    .order("person_name", { ascending: true });

  const rows = (persons || []) as Person[];

  return (
    <div className="page">
      <h2 className="pageTitle">Claim Persons</h2>
      <p className="muted">
        Used in Office Expenses for claim tracking
      </p>

      {/* Add person */}
      <div className="card">
        <h3 className="cardTitle">Add Claim Person</h3>

        <form action="/api/claim-persons/add" method="post" className="cpForm">
  <input
    type="text"
    name="person_name"
    placeholder="Eg. Laxman, Office Boy"
    required
    className="cpInput"
  />
  <button className="primaryBtn cpBtn" type="submit">
    Add
  </button>
</form>

      </div>

      {/* List */}
      <div className="card">
        <h3 className="cardTitle">Existing Persons</h3>

        {rows.length === 0 && (
          <div className="muted">No claim persons added yet</div>
        )}

        <div className="list">
          {rows.map((p) => (
            <div key={p.id} className="listRow">
              <div className="cpLeft">
  <b className="cpName">{p.person_name}</b>
  {!p.is_active && <span className="cpBadge">Inactive</span>}
</div>


              <form
                action="/api/claim-persons/toggle"
                method="post"
              >
                <input type="hidden" name="id" value={p.id} />
                <input
                  type="hidden"
                  name="is_active"
                  value={String(!p.is_active)}
                />
                <button className="cpActionBtn" type="submit">
                  {p.is_active ? "Deactivate" : "Activate"}
                </button>
              </form>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
