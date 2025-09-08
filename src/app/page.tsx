"use client";

import { useEffect, useMemo, useState } from "react";

/* ---- Petit champ numérique réutilisable ---- */
type NumInputProps = {
  label: string;
  value: string;
  onChange: (v: string) => void;
  id: string;
  suffix?: string;
  step?: number | string;
};
function NumInput({
  label,
  value,
  onChange,
  id,
  suffix,
  step = "0.01",
}: NumInputProps) {
  return (
    <label className="flex flex-col gap-1 w-full">
      <span className="text-sm text-gray-800 font-medium">{label}</span>
      <div className="relative">
        <input
          id={id}
          inputMode="decimal"
          type="number"
          step={step}
          className="w-full rounded-xl border border-gray-300 px-3 py-2 pr-10 outline-none focus:ring-2 focus:ring-blue-500"
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
        {suffix ? (
          <span className="pointer-events-none absolute inset-y-0 right-2 flex items-center text-gray-500 text-sm">
            {suffix}
          </span>
        ) : null}
      </div>
    </label>
  );
}

/* ---- Format monétaire (CAD) ---- */
const fmt = new Intl.NumberFormat("fr-CA", {
  style: "currency",
  currency: "CAD",
  maximumFractionDigits: 2,
});

/* ---- Helpers ---- */
const n = (v: string) => {
  const x = parseFloat(String(v ?? "").replace(",", "."));
  return Number.isFinite(x) ? x : 0;
};

/* ---- Taux par défaut échelonnés (dérivés de tes 3 exemples) ----
   - Féd & Prov varient avec le brut (paliers simples)
   - RRQ/AE/RQAP quasiment constants dans tes exemples
   - RRQ2 = 0 %
*/
type Rates = {
  fed: number;
  prov: number;
  rrq: number;
  ae: number;
  rqap: number;
  rrq2: number;
};

function defaultRatesFromBrut(brut: number): Rates {
  // Féd & Prov déjà en paliers (dérivés de tes exemples)
  let fed: number, prov: number;
  if (brut <= 160) {
    fed = 5.8765; // ex.1
    prov = 6.6972; // ex.1
  } else if (brut < 220) {
    fed = 6.8608; // ex.3
    prov = 7.9594; // ex.3
  } else {
    fed = 9.1187; // ex.2
    prov = 10.9059; // ex.2
  }

  // ✅ RRQ en paliers (corrigé)
  let rrq: number;
  if (brut <= 160) {
    rrq = 5.8138; // ex.1 -> 159,62 × 5,8138% = 9,28 $
  } else if (brut < 220) {
    rrq = 5.9177; // ex.3
  } else {
    rrq = 6.0709; // ex.2
  }

  // Les autres sont stables dans tes exemples
  const ae = 1.31; // ≈ 1,31%
  const rqap = 0.494; // ≈ 0,494%
  const rrq2 = 0.0; // non appliqué

  return { fed, prov, rrq, ae, rqap, rrq2 };
}

const STORAGE_KEY = "taxi-paye-inputs-v1";

export default function Page() {
  /* Entrées */
  const [sev, setSev] = useState("");
  const [visa, setVisa] = useState("");
  const [coupons, setCoupons] = useState("");
  const [sts, setSts] = useState("");
  const [essence, setEssence] = useState("");

  /* Charger/sauver les champs (optionnel, juste confort) */
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const d = JSON.parse(raw);
      setSev(d.sev ?? "");
      setVisa(d.visa ?? "");
      setCoupons(d.coupons ?? "");
      setSts(d.sts ?? "");
      setEssence(d.essence ?? "");
    } catch {}
  }, []);
  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ sev, visa, coupons, sts, essence })
      );
    } catch {}
  }, [sev, visa, coupons, sts, essence]);

  /* Calculs de base */
  const b1 = n(sev); // Total SEV
  const b2 = n(visa);
  const b3 = n(coupons);
  const b4 = n(sts);
  const b5 = n(essence);

  const payeBrute = useMemo(() => b1 * 0.4, [b1]); // Paye 40% (brute)
  const solde = useMemo(
    () => b1 - (b2 + b3 + b4 + b5) - payeBrute,
    [b1, b2, b3, b4, b5, payeBrute]
  ); // hors paie

  /* Taux auto selon le brut */
  const rates = useMemo(() => defaultRatesFromBrut(payeBrute), [payeBrute]);

  /* Déductions (montants) — calculées sur la paye brute */
  const dFed = payeBrute * (rates.fed / 100);
  const dProv = payeBrute * (rates.prov / 100);
  const dRrq = payeBrute * (rates.rrq / 100);
  const dRrq2 = payeBrute * (rates.rrq2 / 100);
  const dAe = payeBrute * (rates.ae / 100);
  const dRqap = payeBrute * (rates.rqap / 100);

  const totalDeductions = dFed + dProv + dRrq + dRrq2 + dAe + dRqap;
  const payeNette = Math.max(0, payeBrute - totalDeductions);

  /* Qui paie ? (avant déductions) */
  const badge =
    solde > 0
      ? "Le conducteur paie le propriétaire"
      : solde < 0
      ? "Le propriétaire paie le conducteur"
      : "Aucun versement";
  const badgeColor =
    solde > 0
      ? "border-emerald-200 text-emerald-800 bg-emerald-50"
      : solde < 0
      ? "border-amber-200 text-amber-800 bg-amber-50"
      : "border-gray-200 text-gray-700 bg-gray-50";

  /* Résultat après déductions (petite carte colorée, très courte) */
  // Règle métier demandée : les déductions sont toujours conducteur → propriétaire.
  // Donc on ajuste : résultat_après_déductions = solde + total_déductions
  const soldeApresDeductions = useMemo(
    () => solde + totalDeductions,
    [solde, totalDeductions]
  );
  const apresBadge =
    soldeApresDeductions > 0
      ? "Après déductions : le conducteur paie le propriétaire"
      : soldeApresDeductions < 0
      ? "Après déductions : le propriétaire paie le conducteur"
      : "Après déductions : aucun versement";
  const apresColor =
    soldeApresDeductions > 0
      ? "bg-emerald-50 border-emerald-200 text-emerald-900"
      : soldeApresDeductions < 0
      ? "bg-amber-50 border-amber-200 text-amber-900"
      : "bg-gray-50 border-gray-200 text-gray-800";

  /* Actions */
  const resetTout = () => {
    setSev("");
    setVisa("");
    setCoupons("");
    setSts("");
    setEssence("");
    localStorage.removeItem(STORAGE_KEY);
  };

  return (
    <div className="min-h-screen w-full bg-gray-50 text-gray-900">
      <main className="mx-auto max-w-2xl p-6 sm:p-8">
        <h1 className="text-2xl font-semibold mb-1">
          Calcul de la paye (Taxi)
        </h1>

        <p className="text-sm text-gray-800 mb-6">
          Calcule la <strong>Paye 40%</strong> (brute), applique les{" "}
          <strong>déductions (Québec)</strong> pour la
          <strong> paye nette</strong>, et montre le{" "}
          <strong>solde après avances</strong> pour savoir{" "}
          <strong>qui paie qui</strong>.
        </p>

        {/* Entrées */}
        <div className="grid grid-cols-1 gap-4">
          <NumInput id="sev" label="Total SEV" value={sev} onChange={setSev} />
          <NumInput
            id="visa"
            label="VISA (avances)"
            value={visa}
            onChange={setVisa}
          />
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

        {/* Résultats (avant déductions) */}
        <div className="mt-6 rounded-2xl border border-gray-200 bg-white shadow p-4 sm:p-5">
          <h2 className="text-lg font-medium mb-3">Résultats</h2>

          <div className="flex items-center justify-between py-2">
            <span className="text-gray-700">Paye 40% (brute)</span>
            <span className="font-semibold">{fmt.format(payeBrute)}</span>
          </div>

          <div className="flex items-center justify-between py-2">
            <span className="text-gray-700">
              Solde après avances (peut être + ou −)
            </span>
            <span
              className={`font-semibold ${
                solde < 0
                  ? "text-amber-700"
                  : solde > 0
                  ? "text-emerald-700"
                  : "text-gray-700"
              }`}
            >
              {fmt.format(solde)}
            </span>
          </div>

          <div className="flex items-center justify-between py-2">
            <span className="text-gray-700">Qui paie ?</span>
            <span
              className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-medium ${badgeColor}`}
            >
              {badge}
            </span>
          </div>
        </div>

        {/* Déductions (montants calculés automatiquement) */}
        <div className="mt-6 rounded-2xl border border-gray-200 bg-white shadow p-4 sm:p-5">
          <h2 className="text-lg font-medium mb-3">Déductions sur la paye</h2>

          <div className="rounded-xl border border-gray-100 bg-gray-50 p-3">
            <div className="flex items-center justify-between text-sm py-1">
              <span>Impôt féd</span>
              <span>{fmt.format(dFed)}</span>
            </div>
            <div className="flex items-center justify-between text-sm py-1">
              <span>Impôt prov</span>
              <span>{fmt.format(dProv)}</span>
            </div>
            <div className="flex items-center justify-between text-sm py-1">
              <span>RRQ</span>
              <span>{fmt.format(dRrq)}</span>
            </div>
            <div className="flex items-center justify-between text-sm py-1">
              <span>RRQ2</span>
              <span>{fmt.format(dRrq2)}</span>
            </div>
            <div className="flex items-center justify-between text-sm py-1">
              <span>AE</span>
              <span>{fmt.format(dAe)}</span>
            </div>
            <div className="flex items-center justify-between text-sm py-1">
              <span>RQAP</span>
              <span>{fmt.format(dRqap)}</span>
            </div>
            <div className="mt-2 flex items-center justify-between border-t pt-2">
              <span className="text-gray-900 font-medium">
                Total déductions
              </span>
              <span className="font-semibold">
                {fmt.format(totalDeductions)}
              </span>
            </div>

            <div className="mt-2 flex items-center justify-between">
              <span className="text-gray-900 font-medium">Paye nette</span>
              <span className="font-semibold">{fmt.format(payeNette)}</span>
            </div>
          </div>
        </div>

        {/* ✅ Petite carte : Résultat après déductions */}
        <div
          className={`mt-6 rounded-2xl border shadow p-4 sm:p-5 ${apresColor}`}
        >
          <h2 className="text-lg font-semibold mb-2">
            Résultat après déductions
          </h2>
          <div className="flex items-center justify-between py-1">
            <span>Déductions (conducteur → propriétaire)</span>
            <span className="font-semibold">{fmt.format(totalDeductions)}</span>
          </div>
          <div className="flex items-center justify-between py-1">
            <span>Solde (avant déductions)</span>
            <span className="font-semibold">{fmt.format(solde)}</span>
          </div>
          <div className="mt-3 flex items-center justify-between border-t pt-3">
            <span className="text-base font-medium">{apresBadge}</span>
            <span className="text-base font-semibold">
              {fmt.format(Math.abs(soldeApresDeductions))}
            </span>
          </div>
        </div>

        {/* Actions */}
        <div className="mt-6 flex gap-3">
          <button
            onClick={resetTout}
            className="rounded-xl border border-gray-300 px-4 py-2 text-sm hover:bg-gray-100"
          >
            Réinitialiser tout
          </button>
        </div>

        <p className="mt-4 text-xs text-gray-500">
          Les taux par défaut sont déduits de tes exemples et s’ajustent
          automatiquement selon le brut (paliers).
        </p>
      </main>
    </div>
  );
}
