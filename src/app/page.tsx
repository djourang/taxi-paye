"use client";

import { useEffect, useMemo, useState } from "react";

// Composant champ numérique réutilisable
type NumInputProps = {
  label: string;
  value: string;
  onChange: (v: string) => void;
  id: string;
};

function NumInput({ label, value, onChange, id }: NumInputProps) {
  return (
    <label className="flex flex-col gap-1 w-full">
      <span className="text-sm text-gray-700 font-medium">{label}</span>
      <input
        id={id}
        inputMode="decimal"
        type="number"
        step="0.01"
        className="w-full rounded-xl border border-gray-300 px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}

// Format monétaire (CAD)
const fmt = new Intl.NumberFormat("fr-CA", {
  style: "currency",
  currency: "CAD",
  maximumFractionDigits: 2,
});

// Clé unique pour localStorage
const STORAGE_KEY = "taxi-paye-v1";

export default function Home() {
  // États des champs
  const [sev, setSev] = useState("");
  const [visa, setVisa] = useState("");
  const [coupons, setCoupons] = useState("");
  const [sts, setSts] = useState("");
  const [essence, setEssence] = useState("");

  // Charger depuis localStorage
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const d = JSON.parse(raw);
        setSev(d.sev ?? "");
        setVisa(d.visa ?? "");
        setCoupons(d.coupons ?? "");
        setSts(d.sts ?? "");
        setEssence(d.essence ?? "");
      }
    } catch {}
  }, []);

  // Sauvegarder automatiquement dans localStorage
  useEffect(() => {
    const data = { sev, visa, coupons, sts, essence };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {}
  }, [sev, visa, coupons, sts, essence]);

  // Convertit en nombre flottant
  const n = (v: string) => {
    const x = parseFloat(v.replace(",", "."));
    return Number.isFinite(x) ? x : 0;
  };

  // Variables calculées
  const b1 = n(sev); // Total SEV
  const b2 = n(visa);
  const b3 = n(coupons);
  const b4 = n(sts);
  const b5 = n(essence);

  // Formules identiques à Excel
  const b6 = useMemo(() => b1 * 0.4, [b1]); // Paye 40%
  const b7 = useMemo(
    () => b1 - (b2 + b3 + b4 + b5) - b6,
    [b1, b2, b3, b4, b5, b6]
  );

  // Réinitialiser les champs
  const reset = () => {
    setSev("");
    setVisa("");
    setCoupons("");
    setSts("");
    setEssence("");
    localStorage.removeItem(STORAGE_KEY);
  };

  return (
    <div className="min-h-screen w-full bg-gray-50 text-gray-900">
      <main className="mx-auto max-w-xl p-6 sm:p-8">
        <h1 className="text-2xl font-semibold mb-1">Calcul du Salaire</h1>
        <p className="text-sm text-gray-600 mb-6">
          Remplissez les champs ci-dessous pour calculer automatiquement la{" "}
          <strong>Paye 40%</strong> et savoir <strong>Qui doit à qui</strong>.
        </p>

        {/* Champs d'entrée */}
        <div className="grid grid-cols-1 gap-4">
          <NumInput id="sev" label="Total SEV" value={sev} onChange={setSev} />
          <NumInput id="visa" label="VISA" value={visa} onChange={setVisa} />
          <NumInput
            id="coupons"
            label="Coupons"
            value={coupons}
            onChange={setCoupons}
          />
          <NumInput id="sts" label="STS" value={sts} onChange={setSts} />
          <NumInput
            id="essence"
            label="Essence / Dépenses"
            value={essence}
            onChange={setEssence}
          />
        </div>

        {/* Résultats */}
        <div className="mt-6 rounded-2xl border border-gray-200 bg-white shadow p-4 sm:p-5">
          <h2 className="text-lg font-medium mb-3">Résultats</h2>
          <div className="flex items-center justify-between py-2">
            <span className="text-gray-600">Paye 40%</span>
            <span className="font-semibold">{fmt.format(b6)}</span>
          </div>
          <div className="flex items-center justify-between py-2">
            <span className="text-gray-600">Qui doit à qui ?</span>
            <span
              className={`font-semibold ${
                b7 < 0 ? "text-red-600" : "text-emerald-700"
              }`}
            >
              {fmt.format(b7)}
            </span>
          </div>
          <p className="text-xs text-gray-500 mt-2">
            Exemple : Total SEV=1000, VISA=360, Coupons=120, STS=180, Essence=60
            → Paye=400, Résultat=−120.
          </p>
        </div>

        {/* Bouton reset */}
        <div className="mt-6 flex gap-3">
          <button
            onClick={reset}
            className="rounded-xl border border-gray-300 px-4 py-2 text-sm hover:bg-gray-100"
          >
            Réinitialiser
          </button>
        </div>
      </main>
    </div>
  );
}
