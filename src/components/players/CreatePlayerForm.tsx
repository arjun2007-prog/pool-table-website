// components/players/CreatePlayerForm.tsx
"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function CreatePlayerForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [rating, setRating] = useState("1000");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!name.trim()) {
      setError("Player name is required");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/players", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          rating: parseFloat(rating),
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        setError(data.error || "Failed to create player");
        return;
      }

      setSuccess(`${name} registered successfully`);
      setName("");
      setRating("1000");
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-wrap gap-3 items-end">
      <div className="flex-1 min-w-[180px]">
        <label className="block text-xs font-medium text-zinc-500 mb-1.5 uppercase tracking-wide">
          Name *
        </label>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Player name"
          className="w-full rounded-lg bg-zinc-800 border border-zinc-700 px-3 py-2 text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:ring-1 focus:ring-zinc-500 focus:border-zinc-500 transition-colors duration-150"
        />
      </div>

      <div className="w-28">
        <label className="block text-xs font-medium text-zinc-500 mb-1.5 uppercase tracking-wide">
          Starting ELO
        </label>
        <input
          type="number"
          value={rating}
          onChange={(e) => setRating(e.target.value)}
          min="0"
          step="1"
          className="w-full rounded-lg bg-zinc-800 border border-zinc-700 px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:ring-1 focus:ring-zinc-500 focus:border-zinc-500 transition-colors duration-150"
        />
      </div>

      <button
        type="submit"
        disabled={loading}
        className="rounded-lg bg-white px-5 py-2 text-sm font-semibold text-zinc-900 hover:bg-zinc-100 disabled:opacity-40 transition-colors duration-150"
      >
        {loading ? "Adding..." : "Add Player"}
      </button>

      {error && <p className="w-full text-xs text-red-400">{error}</p>}
      {success && <p className="w-full text-xs text-zinc-400">{success}</p>}
    </form>
  );
}
