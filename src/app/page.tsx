"use client";

import { useEffect, useMemo, useState } from "react";

/* Champ numérique */
type NumInputProps = {
  label: string;
  value: string;
  onChange: (v: string) => void;
  id: string;
  suffix?: string;
  min?: number;
  step?: number | string;
};
function NumInput({
  label,
  value,
  onChange,
  id,
  suffix,
  min,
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
          min={min}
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

/* Format monétaire (CAD) */
const fmt = new Intl.NumberFormat("fr-CA", {
  style: "currency",
  currency: "CAD",
  maximumFractionDigits: 2,
});

/* Storage key */
const STORAGE_KEY = "taxi-paye-simple-v4";

/* Taux par défaut calibrés sur ton exemple (284,80 $ de brut) */
const DEFAULT_RATES = {
  fed: (25.97 / 284.8) * 100, // ≈ 9.11868 %
  prov: (31.06 / 284.8) * 100, // ≈ 10.90590 %
  rrq: (17.29 / 284.8) * 100, // ≈ 6.07093 %
  rrq2: 0, // 0 %
  ae: (1.41 / 284.8) * 100, // ≈ 0.49508 %
  rqap: (3.73 / 284.8) * 100, // ≈ 1.30969 %
};

export default function Page() {
  /* Entrées */
  const [sev, setSev] = useState("");
  const [visa, setVisa] = useState("");
  const [coupons, setCoupons] = useState("");
  const [sts, setSts] = useState("");
  const [essence, setEssence] = useState("");

  /* Taux (%) éditables */
  const [pctFed, setPctFed] = useState(DEFAULT_RATES.fed.toFixed(4));
  const [pctProv, setPctProv] = useState(DEFAULT_RATES.prov.toFixed(4));
  const [pctRrq, setPctRrq] = useState(DEFAULT_RATES.rrq.toFixed(4));
  const [pctRrq2, setPctRrq2] = useState(DEFAULT_RATES.rrq2.toFixed(4));
  const [pctAe, setPctAe] = useState(DEFAULT_RATES.ae.toFixed(4));
  const [pctRqap, setPctRqap] = useState(DEFAULT_RATES.rqap.toFixed(4));

  /* Helpers */
  const n = (v: string) => {
    const x = parseFloat(String(v ?? "").replace(",", "."));
    return Number.isFinite(x) ? x : 0;
  };

  /* Charger depuis localStorage */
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
      setPctFed(d.pctFed ?? DEFAULT_RATES.fed.toFixed(4));
      setPctProv(d.pctProv ?? DEFAULT_RATES.prov.toFixed(4));
      setPctRrq(d.pctRrq ?? DEFAULT_RATES.rrq.toFixed(4));
      setPctRrq2(d.pctRrq2 ?? DEFAULT_RATES.rrq2.toFixed(4));
      setPctAe(d.pctAe ?? DEFAULT_RATES.ae.toFixed(4));
      setPctRqap(d.pctRqap ?? DEFAULT_RATES.rqap.toFixed(4));
    } catch {}
  }, []);

  /* Sauvegarde auto */
  useEffect(() => {
    const data = {
      sev,
      visa,
      coupons,
      sts,
      essence,
      pctFed,
      pctProv,
      pctRrq,
      pctRrq2,
      pctAe,
      pctRqap,
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {}
  }, [
    sev,
    visa,
    coupons,
    sts,
    essence,
    pctFed,
    pctProv,
    pctRrq,
    pctRrq2,
    pctAe,
    pctRqap,
  ]);

  /* Calculs */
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

  /* Déductions depuis les % (sur la paye brute) */
  const dFed = useMemo(
    () => payeBrute * (n(pctFed) / 100),
    [payeBrute, pctFed]
  );
  const dProv = useMemo(
    () => payeBrute * (n(pctProv) / 100),
    [payeBrute, pctProv]
  );
  const dRrq = useMemo(
    () => payeBrute * (n(pctRrq) / 100),
    [payeBrute, pctRrq]
  );
  const dRrq2 = useMemo(
    () => payeBrute * (n(pctRrq2) / 100),
    [payeBrute, pctRrq2]
  );
  const dAe = useMemo(() => payeBrute * (n(pctAe) / 100), [payeBrute, pctAe]);
  const dRqap = useMemo(
    () => payeBrute * (n(pctRqap) / 100),
    [payeBrute, pctRqap]
  );

  const totalDeductions = dFed + dProv + dRrq + dRrq2 + dAe + dRqap;
  const payeNette = Math.max(0, payeBrute - totalDeductions);

  /* Qui paie ? */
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

  /* ➜ Résultat après déductions (court et clair) */
  // Règle métier : les déductions sont toujours conducteur → propriétaire.
  // On ajuste donc: résultat_après_déductions = solde + total_déductions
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
    setPctFed(DEFAULT_RATES.fed.toFixed(4));
    setPctProv(DEFAULT_RATES.prov.toFixed(4));
    setPctRrq(DEFAULT_RATES.rrq.toFixed(4));
    setPctRrq2(DEFAULT_RATES.rrq2.toFixed(4));
    setPctAe(DEFAULT_RATES.ae.toFixed(4));
    setPctRqap(DEFAULT_RATES.rqap.toFixed(4));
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
          <strong>déductions (Québec)</strong> pour afficher la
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
        {/* ➕ PETITE SECTION : Résultat après déductions (colorée) */}
        <div
          className={`mt-6 rounded-2xl border shadow p-4 sm:p-5 ${apresColor}`}
        >
          <h2 className="text-lg font-semibold mb-2">
            Résultat après déductions
          </h2>
          <p className="text-sm opacity-90 mb-3">
            Les déductions sont remises par le conducteur au propriétaire. On
            ajuste donc le résultat :
            <span className="font-medium">
              {" "}
              déductions + solde = résultat après déductions
            </span>
            .
          </p>

          <div className="flex items-center justify-between py-1">
            <span>Déductions retenues (conducteur → propriétaire)</span>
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
        {/* Déductions (calculées) */}
        <div className="mt-6 rounded-2xl border border-gray-200 bg-white shadow p-4 sm:p-5">
          <h2 className="text-lg font-medium mb-3">Déductions sur la paye</h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <NumInput
              id="pfed"
              label="Impôt féd. (%)"
              value={pctFed}
              onChange={setPctFed}
              suffix="%"
            />
            <NumInput
              id="pprov"
              label="Impôt prov. (%)"
              value={pctProv}
              onChange={setPctProv}
              suffix="%"
            />
            <NumInput
              id="prrq"
              label="RRQ (%)"
              value={pctRrq}
              onChange={setPctRrq}
              suffix="%"
            />
            <NumInput
              id="prrq2"
              label="RRQ2 (%)"
              value={pctRrq2}
              onChange={setPctRrq2}
              suffix="%"
            />
            <NumInput
              id="pae"
              label="AE (%)"
              value={pctAe}
              onChange={setPctAe}
              suffix="%"
            />
            <NumInput
              id="prqap"
              label="RQAP (%)"
              value={pctRqap}
              onChange={setPctRqap}
              suffix="%"
            />
          </div>

          <div className="mt-5 rounded-xl border border-gray-100 bg-gray-50 p-3">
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
          Exemple rapide : SEV 712, VISA 437,96 → paye brute 284,80 ; déductions
          79,46 ; solde −10,76 → après déductions : 79,46 − 10,76 = 68,70 →
          <strong>le conducteur paie le propriétaire 68,70 $</strong>.
        </p>
      </main>
    </div>
  );
}
