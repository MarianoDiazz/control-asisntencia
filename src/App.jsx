import { useEffect, useMemo, useRef, useState } from "react";

const STORAGE_KEYS = {
  shifts: "misturnos_v2_shifts",
  settings: "misturnos_v2_settings",
};

const DEFAULT_SETTINGS = {
  hourlyRate: 7600,
  targetHoursPerDay: 8,
  targetWorkDays: 22,
  defaultEntry: "08:00",
  defaultExit: "13:00",
};

const currencyFormatter = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
  maximumFractionDigits: 0,
});

const formatCurrency = (n) => currencyFormatter.format(Number(n || 0));

const formatHours = (totalMinutes) => {
  const safe = Math.max(0, Math.round(totalMinutes || 0));
  const h = Math.floor(safe / 60);
  const m = safe % 60;
  return `${h}h ${m.toString().padStart(2, "0")}m`;
};

const todayISO = () => new Date().toISOString().split("T")[0];

const formatFechaDisplay = (iso) => {
  if (!iso) return "";
  const [y, m, d] = iso.split("-").map(Number);
  const fecha = new Date(y, m - 1, d);
  return fecha.toLocaleDateString("es-AR", {
    weekday: "short",
    day: "2-digit",
    month: "2-digit",
    year: "2-digit",
  });
};

const getMonthKey = (isoDate) => {
  if (!isoDate) return "sin-fecha";
  return isoDate.slice(0, 7); // YYYY-MM
};

const getMonthLabel = (monthKey) => {
  if (monthKey === "all") return "Todos los meses";
  const [year, month] = monthKey.split("-").map(Number);
  const date = new Date(year, month - 1, 1);
  return date.toLocaleDateString("es-AR", {
    month: "long",
    year: "numeric",
  });
};

const safeParseJSON = (raw, fallback) => {
  try {
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

function loadShifts() {
  return safeParseJSON(localStorage.getItem(STORAGE_KEYS.shifts), []);
}

function loadSettings() {
  const saved = safeParseJSON(
    localStorage.getItem(STORAGE_KEYS.settings),
    DEFAULT_SETTINGS
  );

  return {
    ...DEFAULT_SETTINGS,
    ...saved,
    hourlyRate: Number(saved?.hourlyRate ?? DEFAULT_SETTINGS.hourlyRate),
    targetHoursPerDay: Number(
      saved?.targetHoursPerDay ?? DEFAULT_SETTINGS.targetHoursPerDay
    ),
    targetWorkDays: Number(
      saved?.targetWorkDays ?? DEFAULT_SETTINGS.targetWorkDays
    ),
  };
}

function minutesBetween(start, end) {
  const [hE, mE] = start.split(":").map(Number);
  const [hS, mS] = end.split(":").map(Number);

  let diff = hS * 60 + mS - (hE * 60 + mE);
  if (diff <= 0) diff += 24 * 60;
  return diff;
}

function buildShift({ id, fecha, entrada, salida, notes, hourlyRate }) {
  const minutosTrabajados = minutesBetween(entrada, salida);
  return {
    id: id ?? Date.now(),
    fecha,
    entrada,
    salida,
    notes: notes?.trim() || "",
    minutosTrabajados,
    ganancia: (minutosTrabajados / 60) * hourlyRate,
    createdAt: new Date().toISOString(),
  };
}

function StatCard({ label, value, hint }) {
  return (
    <div
      style={{
        background: "#fff",
        borderRadius: 18,
        padding: "14px 14px 12px",
        boxShadow: "0 8px 24px rgba(170, 124, 165, 0.10)",
        border: "1px solid #f0d7ea",
      }}
    >
      <div
        style={{
          fontSize: "0.68rem",
          color: "#9b6e90",
          fontWeight: 700,
          textTransform: "uppercase",
          letterSpacing: "0.06em",
          marginBottom: 6,
        }}
      >
        {label}
      </div>
      <div
        style={{
          color: "#7b365f",
          fontFamily: "'Playfair Display', serif",
          fontWeight: 800,
          fontSize: "1.15rem",
          lineHeight: 1.15,
        }}
      >
        {value}
      </div>
      {hint ? (
        <div style={{ marginTop: 6, fontSize: "0.72rem", color: "#b085a5" }}>
          {hint}
        </div>
      ) : null}
    </div>
  );
}

function ShiftCard({ shift, onDelete, onEdit }) {
  const [confirm, setConfirm] = useState(false);

  return (
    <div
      style={{
        background: "#fff",
        borderRadius: 20,
        boxShadow: "0 10px 28px rgba(170, 124, 165, 0.12)",
        padding: "16px",
        marginBottom: 12,
        border: "1px solid #f1d9eb",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          gap: 12,
          marginBottom: 12,
        }}
      >
        <div>
          <div
            style={{
              fontFamily: "'Playfair Display', serif",
              color: "#7b365f",
              fontWeight: 800,
              fontSize: "0.98rem",
              marginBottom: 4,
            }}
          >
            📅 {formatFechaDisplay(shift.fecha)}
          </div>
          <div style={{ fontSize: "0.72rem", color: "#aa7c9e" }}>
            ID local: {String(shift.id).slice(-6)}
          </div>
        </div>

        {!confirm ? (
          <div style={{ display: "flex", gap: 8 }}>
            <button
              onClick={() => onEdit(shift)}
              style={iconButtonStyle("#f5e6f1", "#7b365f")}
              title="Editar turno"
            >
              ✏️
            </button>
            <button
              onClick={() => setConfirm(true)}
              style={iconButtonStyle("#fdecef", "#b94d73")}
              title="Eliminar turno"
            >
              🗑️
            </button>
          </div>
        ) : (
          <div style={{ display: "flex", gap: 6 }}>
            <button
              onClick={() => onDelete(shift.id)}
              style={smallActionButton("#c9537b", "#fff")}
            >
              Eliminar
            </button>
            <button
              onClick={() => setConfirm(false)}
              style={smallActionButton("#f0dff0", "#7b365f")}
            >
              Cancelar
            </button>
          </div>
        )}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 12 }}>
        <div style={timeBoxStyle}>
          <div style={timeBoxLabelStyle}>Entrada</div>
          <div style={timeBoxValueStyle}>{shift.entrada}</div>
        </div>
        <div style={timeBoxStyle}>
          <div style={timeBoxLabelStyle}>Salida</div>
          <div style={timeBoxValueStyle}>{shift.salida}</div>
        </div>
      </div>

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          gap: 10,
          alignItems: "center",
          flexWrap: "wrap",
        }}
      >
        <div style={{ color: "#7b365f", fontWeight: 700, fontSize: "0.92rem" }}>
          ⏱ {formatHours(shift.minutosTrabajados)}
        </div>
        <div
          style={{
            background: "linear-gradient(135deg, #d46d96, #ee9fc1)",
            borderRadius: 12,
            padding: "8px 12px",
            color: "#fff",
            fontFamily: "'Playfair Display', serif",
            fontWeight: 800,
            fontSize: "1rem",
          }}
        >
          {formatCurrency(shift.ganancia)}
        </div>
      </div>

      {shift.notes ? (
        <div
          style={{
            marginTop: 12,
            background: "#fcf4fa",
            border: "1px solid #f2dced",
            borderRadius: 14,
            padding: "10px 12px",
            color: "#8c5f7f",
            fontSize: "0.82rem",
            lineHeight: 1.45,
          }}
        >
          📝 {shift.notes}
        </div>
      ) : null}
    </div>
  );
}

const iconButtonStyle = (bg, color) => ({
  background: bg,
  color,
  border: "none",
  borderRadius: 12,
  padding: "8px 10px",
  cursor: "pointer",
  fontSize: "1rem",
});

const smallActionButton = (bg, color) => ({
  background: bg,
  color,
  border: "none",
  borderRadius: 10,
  padding: "7px 10px",
  cursor: "pointer",
  fontSize: "0.72rem",
  fontWeight: 800,
});

const timeBoxStyle = {
  background: "#fdf5fa",
  borderRadius: 16,
  padding: "10px 12px",
  textAlign: "center",
  border: "1px solid #f3dce9",
};

const timeBoxLabelStyle = {
  fontSize: "0.68rem",
  color: "#a36f91",
  fontWeight: 800,
  textTransform: "uppercase",
  letterSpacing: "0.05em",
  marginBottom: 4,
};

const timeBoxValueStyle = {
  color: "#7b365f",
  fontFamily: "'Playfair Display', serif",
  fontWeight: 800,
  fontSize: "1.15rem",
};

const inputStyle = {
  width: "100%",
  padding: "14px 14px",
  borderRadius: 16,
  border: "1.5px solid #eed4e8",
  background: "#fff",
  color: "#6f3656",
  fontFamily: "'DM Sans', sans-serif",
  fontSize: "1rem",
  fontWeight: 600,
  outline: "none",
};

const labelStyle = {
  display: "block",
  fontSize: "0.7rem",
  fontWeight: 800,
  color: "#9b6e90",
  textTransform: "uppercase",
  letterSpacing: "0.06em",
  marginBottom: 6,
};

export default function TimeClock() {
  const [settings, setSettings] = useState(loadSettings);
  const [turnos, setTurnos] = useState(loadShifts);

  const [fecha, setFecha] = useState(todayISO());
  const [entrada, setEntrada] = useState(settings.defaultEntry || "08:00");
  const [salida, setSalida] = useState(settings.defaultExit || "13:00");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");
  const [flash, setFlash] = useState(false);
  const [tab, setTab] = useState("form");
  const [editingId, setEditingId] = useState(null);
  const [selectedMonth, setSelectedMonth] = useState("all");

  const fileInputRef = useRef(null);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.shifts, JSON.stringify(turnos));
  }, [turnos]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
  }, [settings]);

  const monthOptions = useMemo(() => {
    const unique = Array.from(new Set(turnos.map((t) => getMonthKey(t.fecha))))
      .sort((a, b) => b.localeCompare(a));
    return ["all", ...unique];
  }, [turnos]);

  const filteredShifts = useMemo(() => {
    const base =
      selectedMonth === "all"
        ? turnos
        : turnos.filter((t) => getMonthKey(t.fecha) === selectedMonth);

    return [...base].sort((a, b) => {
      const byDate = b.fecha.localeCompare(a.fecha);
      if (byDate !== 0) return byDate;
      return Number(b.id) - Number(a.id);
    });
  }, [turnos, selectedMonth]);

  const totalMinutosFiltrados = filteredShifts.reduce(
    (acc, t) => acc + t.minutosTrabajados,
    0
  );
  const totalGananciaFiltrada = filteredShifts.reduce(
    (acc, t) => acc + t.ganancia,
    0
  );
  const promedioMinutos =
    filteredShifts.length > 0 ? totalMinutosFiltrados / filteredShifts.length : 0;

  const monthlyTargetMinutes =
    settings.targetHoursPerDay * 60 * settings.targetWorkDays;
  const progressPct =
    monthlyTargetMinutes > 0
      ? Math.min((totalMinutosFiltrados / monthlyTargetMinutes) * 100, 100)
      : 0;

  const resetForm = () => {
    setFecha(todayISO());
    setEntrada(settings.defaultEntry || "08:00");
    setSalida(settings.defaultExit || "13:00");
    setNotes("");
    setEditingId(null);
    setError("");
  };

  const validateForm = () => {
    if (!fecha) return "Elegí una fecha.";
    if (!entrada || !salida) return "Completá ambos horarios.";
    if (entrada === salida) return "La entrada y la salida no pueden ser iguales.";

    const diff = minutesBetween(entrada, salida);
    if (diff > 16 * 60) {
      return "Ese turno supera 16 horas. Revisá si cargaste bien los horarios.";
    }

    return "";
  };

  const registrarOActualizar = () => {
    const validationError = validateForm();
    if (validationError) {
      setError(validationError);
      return;
    }

    setError("");

    const newShift = buildShift({
      id: editingId || Date.now(),
      fecha,
      entrada,
      salida,
      notes,
      hourlyRate: settings.hourlyRate,
    });

    setTurnos((prev) => {
      if (editingId) {
        return prev.map((t) => (t.id === editingId ? newShift : t));
      }
      return [newShift, ...prev];
    });

    setFlash(true);
    setTimeout(() => setFlash(false), 650);
    resetForm();
    setTab("historial");
  };

  const eliminar = (id) => {
    setTurnos((prev) => prev.filter((t) => t.id !== id));
    if (editingId === id) resetForm();
  };

  const editar = (shift) => {
    setFecha(shift.fecha);
    setEntrada(shift.entrada);
    setSalida(shift.salida);
    setNotes(shift.notes || "");
    setEditingId(shift.id);
    setError("");
    setTab("form");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const exportBackup = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      app: "MisTurnos",
      version: 2,
      settings,
      shifts: turnos,
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });

    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `misturnos-backup-${todayISO()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const restoreBackup = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const parsed = JSON.parse(text);

      if (!Array.isArray(parsed?.shifts) || !parsed?.settings) {
        throw new Error("Formato inválido");
      }

      setTurnos(parsed.shifts);
      setSettings({
        ...DEFAULT_SETTINGS,
        ...parsed.settings,
        hourlyRate: Number(
          parsed.settings.hourlyRate ?? DEFAULT_SETTINGS.hourlyRate
        ),
        targetHoursPerDay: Number(
          parsed.settings.targetHoursPerDay ?? DEFAULT_SETTINGS.targetHoursPerDay
        ),
        targetWorkDays: Number(
          parsed.settings.targetWorkDays ?? DEFAULT_SETTINGS.targetWorkDays
        ),
      });

      resetForm();
      setSelectedMonth("all");
      setTab("historial");
    } catch {
      setError("No pude restaurar el archivo. Verificá que sea un backup válido.");
    } finally {
      event.target.value = "";
    }
  };

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;700;800;900&family=DM+Sans:wght@400;500;700;800&display=swap');

        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        html, body, #root {
          min-height: 100%;
          background: #fff8fc;
          font-family: 'DM Sans', sans-serif;
          -webkit-font-smoothing: antialiased;
          text-rendering: optimizeLegibility;
        }

        body {
          color: #5f314e;
        }

        button, input, textarea, select {
          font: inherit;
        }

        input[type="time"], input[type="date"], input[type="month"] {
          -webkit-appearance: none;
          appearance: none;
        }

        input[type="time"]::-webkit-calendar-picker-indicator,
        input[type="date"]::-webkit-calendar-picker-indicator,
        input[type="month"]::-webkit-calendar-picker-indicator {
          opacity: 0.45;
          cursor: pointer;
        }

        textarea {
          resize: vertical;
          min-height: 92px;
        }

        @keyframes slideIn {
          from { opacity: 0; transform: translateY(8px); }
          to   { opacity: 1; transform: translateY(0); }
        }

        @keyframes pulse {
          0%   { box-shadow: 0 0 0 0 rgba(212, 109, 150, 0.30); }
          70%  { box-shadow: 0 0 0 18px rgba(212, 109, 150, 0); }
          100% { box-shadow: 0 0 0 0 rgba(212, 109, 150, 0); }
        }

        .card-enter { animation: slideIn .24s ease; }
        .flash { animation: pulse .65s ease; }

        ::-webkit-scrollbar { width: 6px; }
        ::-webkit-scrollbar-thumb {
          background: #e5bfd8;
          border-radius: 20px;
        }
      `}</style>

      <div
        style={{
          maxWidth: 520,
          margin: "0 auto",
          minHeight: "100vh",
          background:
            "linear-gradient(180deg, #fff8fc 0%, #fdf5fb 55%, #fcf0f7 100%)",
        }}
      >
        <div
          style={{
            background: "linear-gradient(160deg, #9c5f86 0%, #d27ca7 100%)",
            padding: "24px 18px 42px",
            borderRadius: "0 0 30px 30px",
            boxShadow: "0 12px 30px rgba(179, 108, 147, 0.25)",
            position: "relative",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              position: "absolute",
              top: -28,
              right: -12,
              width: 120,
              height: 120,
              borderRadius: "50%",
              background: "rgba(255,255,255,0.10)",
            }}
          />
          <div
            style={{
              position: "absolute",
              bottom: -40,
              left: -22,
              width: 160,
              height: 160,
              borderRadius: "50%",
              background: "rgba(255,255,255,0.07)",
            }}
          />

          <div style={{ position: "relative", zIndex: 1 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
              <span style={{ fontSize: "1.5rem" }}>🕐</span>
              <h1
                style={{
                  color: "#fff",
                  fontFamily: "'Playfair Display', serif",
                  fontWeight: 900,
                  fontSize: "1.45rem",
                }}
              >
                MisTurnos
              </h1>
            </div>

            <p style={{ color: "rgba(255,255,255,0.82)", fontSize: "0.86rem" }}>
              Control local de horarios, horas y ganancia.
            </p>

            <div
              style={{
                marginTop: 10,
                display: "inline-flex",
                background: "rgba(255,255,255,0.18)",
                color: "#fff",
                borderRadius: 999,
                padding: "8px 12px",
                fontSize: "0.82rem",
                fontWeight: 700,
              }}
            >
              Tarifa actual: {formatCurrency(settings.hourlyRate)}/h
            </div>
          </div>
        </div>

        <div style={{ padding: "0 14px 18px" }}>
          <div
            className={flash ? "flash" : ""}
            style={{
              marginTop: -20,
              background: "linear-gradient(135deg, #f9e8f4, #f6eefb)",
              border: "1px solid #efd6ea",
              borderRadius: 24,
              padding: "18px 16px",
              boxShadow: "0 10px 28px rgba(170, 124, 165, 0.12)",
            }}
          >
            <div
              style={{
                fontSize: "0.72rem",
                color: "#9a6b91",
                fontWeight: 800,
                textTransform: "uppercase",
                letterSpacing: "0.06em",
                marginBottom: 12,
              }}
            >
              📊 Resumen {selectedMonth === "all" ? "general" : "del mes"}
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <StatCard
                label="Ganancia"
                value={formatCurrency(totalGananciaFiltrada)}
                hint={
                  selectedMonth === "all"
                    ? "total acumulado"
                    : getMonthLabel(selectedMonth)
                }
              />
              <StatCard
                label="Horas"
                value={formatHours(totalMinutosFiltrados)}
                hint={`${filteredShifts.length} turno${filteredShifts.length !== 1 ? "s" : ""}`}
              />
              <StatCard
                label="Promedio"
                value={formatHours(promedioMinutos)}
                hint="por turno"
              />
              <StatCard
                label="Tarifa"
                value={formatCurrency(settings.hourlyRate)}
                hint="editable"
              />
            </div>

            <div style={{ marginTop: 14 }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  fontSize: "0.72rem",
                  color: "#9b6e90",
                  marginBottom: 6,
                }}
              >
                <span>Meta mensual</span>
                <span>{Math.round(progressPct)}%</span>
              </div>
              <div
                style={{
                  height: 8,
                  background: "#edd8e8",
                  borderRadius: 999,
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    height: "100%",
                    width: `${progressPct}%`,
                    background: "linear-gradient(90deg, #cf6a95, #eaa1c2)",
                    borderRadius: 999,
                    transition: "width .4s ease",
                  }}
                />
              </div>
              <div
                style={{
                  marginTop: 6,
                  textAlign: "right",
                  fontSize: "0.7rem",
                  color: "#b085a5",
                }}
              >
                meta: {settings.targetWorkDays} jornadas × {settings.targetHoursPerDay}h
              </div>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              gap: 8,
              background: "#f4e5ef",
              borderRadius: 16,
              padding: 4,
              marginTop: 16,
              marginBottom: 16,
            }}
          >
            {[
              { key: "form", label: editingId ? "✏️ Editar turno" : "➕ Nuevo turno" },
              { key: "historial", label: `📋 Historial (${filteredShifts.length})` },
              { key: "settings", label: "⚙️ Ajustes" },
            ].map((item) => (
              <button
                key={item.key}
                onClick={() => setTab(item.key)}
                style={{
                  flex: 1,
                  border: "none",
                  borderRadius: 12,
                  padding: "11px 8px",
                  cursor: "pointer",
                  background: tab === item.key ? "#fff" : "transparent",
                  color: tab === item.key ? "#7b365f" : "#9a6f90",
                  fontWeight: 800,
                  fontSize: "0.78rem",
                  boxShadow:
                    tab === item.key ? "0 4px 14px rgba(170, 124, 165, 0.10)" : "none",
                }}
              >
                {item.label}
              </button>
            ))}
          </div>

          {tab === "form" && (
            <div
              className="card-enter"
              style={{
                background: "#fff",
                borderRadius: 24,
                padding: "18px 16px",
                boxShadow: "0 10px 28px rgba(170, 124, 165, 0.10)",
                border: "1px solid #f0d7ea",
              }}
            >
              <h2
                style={{
                  fontFamily: "'Playfair Display', serif",
                  color: "#7b365f",
                  fontWeight: 800,
                  fontSize: "1.1rem",
                  marginBottom: 16,
                }}
              >
                {editingId ? "✏️ Editar turno" : "➕ Registrar turno"}
              </h2>

              <div style={{ marginBottom: 14 }}>
                <label style={labelStyle}>📅 Fecha</label>
                <input
                  type="date"
                  value={fecha}
                  onChange={(e) => setFecha(e.target.value)}
                  style={inputStyle}
                />
              </div>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: 12,
                  marginBottom: 14,
                }}
              >
                <div>
                  <label style={labelStyle}>🟢 Entrada</label>
                  <input
                    type="time"
                    value={entrada}
                    onChange={(e) => setEntrada(e.target.value)}
                    style={{ ...inputStyle, textAlign: "center", fontSize: "1.08rem" }}
                  />
                </div>
                <div>
                  <label style={labelStyle}>🔴 Salida</label>
                  <input
                    type="time"
                    value={salida}
                    onChange={(e) => setSalida(e.target.value)}
                    style={{ ...inputStyle, textAlign: "center", fontSize: "1.08rem" }}
                  />
                </div>
              </div>

              <div style={{ marginBottom: 14 }}>
                <label style={labelStyle}>📝 Notas opcionales</label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Ej: salí antes, cubrí a alguien, jornada especial..."
                  style={inputStyle}
                />
              </div>

              {entrada && salida ? (
                <div
                  style={{
                    marginBottom: 14,
                    background: "#fbf3f9",
                    border: "1px solid #f1dced",
                    borderRadius: 16,
                    padding: "12px 14px",
                    color: "#8b5f7d",
                    fontSize: "0.86rem",
                    lineHeight: 1.5,
                  }}
                >
                  <div style={{ fontWeight: 800, color: "#7b365f", marginBottom: 4 }}>
                    Vista previa del turno
                  </div>
                  <div>⏱ {formatHours(minutesBetween(entrada, salida))}</div>
                  <div>
                    💸 {formatCurrency((minutesBetween(entrada, salida) / 60) * settings.hourlyRate)}
                  </div>
                </div>
              ) : null}

              {error ? (
                <div
                  style={{
                    background: "#fdeef3",
                    border: "1px solid #f2bfd1",
                    color: "#c05279",
                    borderRadius: 14,
                    padding: "10px 12px",
                    marginBottom: 14,
                    fontSize: "0.84rem",
                    fontWeight: 700,
                  }}
                >
                  ⚠️ {error}
                </div>
              ) : null}

              <div style={{ display: "grid", gap: 10 }}>
                <button
                  onClick={registrarOActualizar}
                  style={{
                    width: "100%",
                    border: "none",
                    borderRadius: 18,
                    padding: "16px 14px",
                    background: "linear-gradient(135deg, #d25f8c 0%, #ea90b9 100%)",
                    color: "#fff",
                    fontWeight: 800,
                    cursor: "pointer",
                    boxShadow: "0 8px 22px rgba(210, 95, 140, 0.28)",
                    fontSize: "1rem",
                  }}
                >
                  {editingId ? "Guardar cambios" : "Registrar turno"}
                </button>

                {editingId ? (
                  <button
                    onClick={resetForm}
                    style={{
                      width: "100%",
                      border: "1.5px solid #ead4e6",
                      borderRadius: 16,
                      padding: "14px",
                      background: "#fff",
                      color: "#8a5a7a",
                      fontWeight: 800,
                      cursor: "pointer",
                    }}
                  >
                    Cancelar edición
                  </button>
                ) : null}
              </div>
            </div>
          )}

          {tab === "historial" && (
            <div className="card-enter">
              <div
                style={{
                  background: "#fff",
                  borderRadius: 22,
                  padding: "14px",
                  boxShadow: "0 10px 28px rgba(170, 124, 165, 0.10)",
                  border: "1px solid #f0d7ea",
                  marginBottom: 14,
                }}
              >
                <label style={labelStyle}>🗂 Filtrar por mes</label>
                <select
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                  style={inputStyle}
                >
                  {monthOptions.map((monthKey) => (
                    <option key={monthKey} value={monthKey}>
                      {getMonthLabel(monthKey)}
                    </option>
                  ))}
                </select>
              </div>

              {filteredShifts.length === 0 ? (
                <div
                  style={{
                    textAlign: "center",
                    background: "#fff",
                    borderRadius: 24,
                    padding: "34px 20px",
                    color: "#b08aa6",
                    boxShadow: "0 10px 28px rgba(170, 124, 165, 0.10)",
                    border: "1px solid #f0d7ea",
                  }}
                >
                  <div style={{ fontSize: "3rem", marginBottom: 10 }}>🕰️</div>
                  <p style={{ fontWeight: 700, fontSize: "0.92rem" }}>
                    No hay turnos para este filtro.
                  </p>
                  <button
                    onClick={() => {
                      setSelectedMonth("all");
                      setTab("form");
                    }}
                    style={{
                      marginTop: 14,
                      border: "1.5px solid #e8d0e2",
                      background: "#fff",
                      color: "#8f617f",
                      borderRadius: 14,
                      padding: "10px 16px",
                      cursor: "pointer",
                      fontWeight: 800,
                    }}
                  >
                    Registrar uno nuevo
                  </button>
                </div>
              ) : (
                filteredShifts.map((shift) => (
                  <ShiftCard
                    key={shift.id}
                    shift={shift}
                    onDelete={eliminar}
                    onEdit={editar}
                  />
                ))
              )}
            </div>
          )}

          {tab === "settings" && (
            <div
              className="card-enter"
              style={{
                display: "grid",
                gap: 14,
              }}
            >
              <div
                style={{
                  background: "#fff",
                  borderRadius: 24,
                  padding: "18px 16px",
                  boxShadow: "0 10px 28px rgba(170, 124, 165, 0.10)",
                  border: "1px solid #f0d7ea",
                }}
              >
                <h2
                  style={{
                    fontFamily: "'Playfair Display', serif",
                    color: "#7b365f",
                    fontWeight: 800,
                    fontSize: "1.1rem",
                    marginBottom: 16,
                  }}
                >
                  ⚙️ Ajustes
                </h2>

                <div style={{ display: "grid", gap: 14 }}>
                  <div>
                    <label style={labelStyle}>💸 Valor por hora</label>
                    <input
                      type="number"
                      min="0"
                      step="100"
                      value={settings.hourlyRate}
                      onChange={(e) =>
                        setSettings((prev) => ({
                          ...prev,
                          hourlyRate: Number(e.target.value || 0),
                        }))
                      }
                      style={inputStyle}
                    />
                  </div>

                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "1fr 1fr",
                      gap: 12,
                    }}
                  >
                    <div>
                      <label style={labelStyle}>🎯 Horas objetivo por día</label>
                      <input
                        type="number"
                        min="1"
                        max="24"
                        value={settings.targetHoursPerDay}
                        onChange={(e) =>
                          setSettings((prev) => ({
                            ...prev,
                            targetHoursPerDay: Number(e.target.value || 0),
                          }))
                        }
                        style={inputStyle}
                      />
                    </div>

                    <div>
                      <label style={labelStyle}>📆 Jornadas objetivo al mes</label>
                      <input
                        type="number"
                        min="1"
                        max="31"
                        value={settings.targetWorkDays}
                        onChange={(e) =>
                          setSettings((prev) => ({
                            ...prev,
                            targetWorkDays: Number(e.target.value || 0),
                          }))
                        }
                        style={inputStyle}
                      />
                    </div>
                  </div>

                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "1fr 1fr",
                      gap: 12,
                    }}
                  >
                    <div>
                      <label style={labelStyle}>🟢 Entrada habitual</label>
                      <input
                        type="time"
                        value={settings.defaultEntry}
                        onChange={(e) =>
                          setSettings((prev) => ({
                            ...prev,
                            defaultEntry: e.target.value,
                          }))
                        }
                        style={{ ...inputStyle, textAlign: "center" }}
                      />
                    </div>

                    <div>
                      <label style={labelStyle}>🔴 Salida habitual</label>
                      <input
                        type="time"
                        value={settings.defaultExit}
                        onChange={(e) =>
                          setSettings((prev) => ({
                            ...prev,
                            defaultExit: e.target.value,
                          }))
                        }
                        style={{ ...inputStyle, textAlign: "center" }}
                      />
                    </div>
                  </div>

                  <div
                    style={{
                      background: "#fbf3f9",
                      border: "1px solid #f1dced",
                      borderRadius: 16,
                      padding: "12px 14px",
                      color: "#8d617f",
                      fontSize: "0.84rem",
                      lineHeight: 1.5,
                    }}
                  >
                    Los cambios se guardan solos en este dispositivo.
                  </div>
                </div>
              </div>

              <div
                style={{
                  background: "#fff",
                  borderRadius: 24,
                  padding: "18px 16px",
                  boxShadow: "0 10px 28px rgba(170, 124, 165, 0.10)",
                  border: "1px solid #f0d7ea",
                }}
              >
                <h2
                  style={{
                    fontFamily: "'Playfair Display', serif",
                    color: "#7b365f",
                    fontWeight: 800,
                    fontSize: "1.1rem",
                    marginBottom: 16,
                  }}
                >
                  🧰 Respaldo local
                </h2>

                <div style={{ display: "grid", gap: 10 }}>
                  <button
                    onClick={exportBackup}
                    style={{
                      border: "none",
                      borderRadius: 16,
                      padding: "14px",
                      background: "#f4e3ef",
                      color: "#7b365f",
                      fontWeight: 800,
                      cursor: "pointer",
                    }}
                  >
                    Descargar backup JSON
                  </button>

                  <button
                    onClick={() => fileInputRef.current?.click()}
                    style={{
                      border: "none",
                      borderRadius: 16,
                      padding: "14px",
                      background: "#fdf0f6",
                      color: "#9a577c",
                      fontWeight: 800,
                      cursor: "pointer",
                    }}
                  >
                    Restaurar desde backup
                  </button>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".json,application/json"
                    onChange={restoreBackup}
                    style={{ display: "none" }}
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        <div
          style={{
            textAlign: "center",
            padding: "10px 16px 20px",
            color: "#c197b3",
            fontSize: "0.72rem",
            fontWeight: 700,
          }}
        >
          MisTurnos · datos guardados localmente 🔒
        </div>
      </div>
    </>
  );
}