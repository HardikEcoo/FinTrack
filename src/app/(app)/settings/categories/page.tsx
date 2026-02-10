import { supabaseServer } from "@/lib/supabaseServer";

export default async function CategoriesPage() {
  const supabase = supabaseServer();

  const { data: categories, error } = await supabase
    .from("personal_categories")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    return <div className="p-6 text-red-600">Error loading categories</div>;
  }

  return (
    <main className="p-6 max-w-2xl">
      <h1 className="text-2xl font-bold">Personal Categories</h1>
      <p className="text-gray-600 mt-1">
        Categories used only for personal expenses.
      </p>

      <form
        action="/api/categories/add"
        method="post"
        className="mt-6 flex gap-2"
      >
        <input
          name="name"
          required
          placeholder="New category name"
          className="flex-1 rounded-lg border px-3 py-2"
        />
        <button className="rounded-lg bg-black px-4 py-2 text-white">
          Add
        </button>
      </form>

      <ul className="mt-6 space-y-2">
        {categories?.length === 0 && (
          <li className="text-gray-500">No categories yet</li>
        )}

        {categories?.map((cat) => (
          <li
            key={cat.id}
            className="flex justify-between rounded-lg border px-3 py-2"
          >
            <span>{cat.name}</span>
            <span className="text-xs text-gray-500">
              {cat.is_active ? "Active" : "Inactive"}
            </span>
          </li>
        ))}
      </ul>
    </main>
  );
}
