/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { Sparkles, Brain, HelpCircle, Eye, AlertTriangle, ChevronRight, Loader2, Plus, RefreshCw, Milestone, ShieldAlert } from "lucide-react";
import { Patient, AICopilotResponse } from "../types";
import { calculateExactAge } from "./PatientHeader";

interface CopilotSidebarProps {
  patient: Patient;
  reason: string;
  currentIllness: string;
  physicalExam: string;
  onInsertText: (field: string, text: string, append?: boolean) => void;
}

export default function CopilotSidebar({
  patient,
  reason,
  currentIllness,
  physicalExam,
  onInsertText,
}: CopilotSidebarProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<AICopilotResponse | null>(null);

  // Auto trigger reasoning whenever inputs change, with a debounce
  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      triggerClinicalReasoning();
    }, 1500); // 1.5 second debounce as requested in Step 3

    return () => clearTimeout(delayDebounceFn);
  }, [reason, currentIllness, physicalExam, patient.id]);

  const triggerClinicalReasoning = async () => {
    setLoading(true);
    setError(null);

    const ageInfo = calculateExactAge(patient.birthDate);
    const patientContext = {
      ageStr: ageInfo.text,
      sex: patient.sex,
      perinatal: patient.perinatal,
      personal: patient.personal,
    };

    try {
      const response = await fetch("/api/copilot/reason", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          reason,
          currentIllness,
          physicalExam,
          patientContext,
        }),
      });

      if (!response.ok) {
        throw new Error("Error en la conexión con el servidor de Copiloto");
      }

      const result = await response.json();
      setData(result);
    } catch (err: any) {
      console.error(err);
      setError("No se pudo obtener el análisis del Copiloto en tiempo real.");
    } finally {
      setLoading(false);
    }
  };

  const ageInfo = calculateExactAge(patient.birthDate);

  return (
    <div id="copilot-sidebar-container" className="bg-slate-900 text-slate-100 rounded-xl border border-slate-800 shadow-xl p-4 flex flex-col h-full overflow-y-auto">
      {/* Sidebar Header */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-indigo-500/20 text-indigo-400 rounded-lg animate-pulse">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-slate-100 text-sm flex items-center gap-1.5">
              Copiloto IA Clínico
            </h3>
            <p className="text-[10px] text-slate-400">Razonamiento dinámico en tiempo real</p>
          </div>
        </div>

        <button
          type="button"
          onClick={triggerClinicalReasoning}
          disabled={loading}
          className="p-1 text-slate-400 hover:text-white hover:bg-slate-800 rounded transition-all"
          title="Forzar actualización"
        >
          {loading ? (
            <Loader2 className="w-4 h-4 animate-spin text-indigo-400" />
          ) : (
            <RefreshCw className="w-4 h-4" />
          )}
        </button>
      </div>

      {error && (
        <div className="p-3 bg-red-950/40 border border-red-900/50 text-red-300 rounded-lg text-xs mb-4">
          {error}
        </div>
      )}

      {/* Main Content Area */}
      <div className="space-y-5 flex-1">
        {/* 1. Diagnósticos Diferenciales */}
        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5 mb-2.5">
            <Brain className="w-4 h-4 text-pink-400" />
            Diagnósticos Diferenciales Sugeridos
          </h4>

          {loading && !data ? (
            <div className="flex items-center gap-2 py-4 justify-center text-xs text-slate-400">
              <Loader2 className="w-4 h-4 animate-spin text-pink-400" />
              <span>Analizando clínica del paciente...</span>
            </div>
          ) : data?.differentials && data.differentials.length > 0 ? (
            <div className="space-y-2">
              {data.differentials.map((diff, idx) => (
                <div
                  key={idx}
                  className="bg-slate-800/60 border border-slate-800/80 rounded-lg p-2.5 text-xs hover:border-slate-700 transition-all group"
                >
                  <div className="flex items-start justify-between gap-1.5 mb-1">
                    <span className="font-semibold text-slate-200">{diff.name}</span>
                    <div className="flex items-center gap-1 shrink-0">
                      <span
                        className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider ${
                          diff.probability === "Alta"
                            ? "bg-red-500/20 text-red-400 border border-red-500/20"
                            : diff.probability === "Media"
                            ? "bg-amber-500/20 text-amber-400 border border-amber-500/20"
                            : "bg-blue-500/20 text-blue-400 border border-blue-500/20"
                        }`}
                      >
                        {diff.probability}
                      </span>
                      <button
                        onClick={() => onInsertText("diagnosis", diff.name, false)}
                        title="Insertar en Diagnóstico"
                        className="p-1 bg-slate-700 hover:bg-indigo-600 rounded text-slate-300 hover:text-white transition-all opacity-0 group-hover:opacity-100"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-relaxed">{diff.reason}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-[11px] text-slate-500 italic py-2">
              Escriba en "Motivo de Consulta" o "Enfermedad Actual" para generar hipótesis clínicas de la IA.
            </p>
          )}
        </div>

        {/* 2. Preguntas Relevantes */}
        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5 mb-2">
            <HelpCircle className="w-4 h-4 text-emerald-400" />
            Preguntas de Indagación Clave
          </h4>

          {data?.suggestedQuestions && data.suggestedQuestions.length > 0 ? (
            <div className="space-y-1.5 text-xs">
              {data.suggestedQuestions.map((q, idx) => (
                <div
                  key={idx}
                  className="flex items-start justify-between gap-2 bg-slate-800/40 p-2 rounded-lg border border-slate-800/40 group"
                >
                  <p className="text-slate-300 leading-relaxed text-[11px] flex-1">
                    "{q}"
                  </p>
                  <button
                    onClick={() => onInsertText("currentIllness", `Pregunta clínica: ${q}`, true)}
                    title="Añadir nota a Enfermedad Actual"
                    className="p-1 bg-slate-700 hover:bg-indigo-600 rounded text-slate-300 hover:text-white shrink-0 transition-all opacity-0 group-hover:opacity-100"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-[11px] text-slate-500 italic py-1">
              No hay preguntas sugeridas en este momento.
            </p>
          )}
        </div>

        {/* 3. Guía de Examen Físico */}
        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5 mb-2">
            <Eye className="w-4 h-4 text-sky-400" />
            Guía de Exploración Física
          </h4>

          {data?.physicalExamGuide && data.physicalExamGuide.length > 0 ? (
            <div className="space-y-1.5 text-[11px] text-slate-300">
              {data.physicalExamGuide.map((item, idx) => (
                <div
                  key={idx}
                  className="flex items-start justify-between gap-2 bg-slate-800/40 p-2 rounded-lg border border-slate-800/40 group"
                >
                  <span className="flex items-center gap-1.5 text-slate-300">
                    <ChevronRight className="w-3 h-3 text-sky-400 shrink-0" />
                    <span>{item}</span>
                  </span>
                  <button
                    onClick={() => onInsertText("physicalExam", item, true)}
                    title="Añadir a Examen Físico"
                    className="p-1 bg-slate-700 hover:bg-indigo-600 rounded text-slate-300 hover:text-white shrink-0 transition-all opacity-0 group-hover:opacity-100"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-[11px] text-slate-500 italic py-1">
              Complete la sintomatología para ver una guía de maniobras de examen físico.
            </p>
          )}
        </div>

        {/* 4. Alertas de Desarrollo, Prevención & Crianza */}
        <div className="border-t border-slate-800 pt-4 mt-2">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5 mb-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-400 animate-pulse" />
            Alertas de Desarrollo & Prevención
          </h4>

          <div className="bg-amber-950/20 border border-amber-900/40 rounded-xl p-3 space-y-3.5">
            {/* Context tag */}
            <div className="flex items-center justify-between text-[10px] text-amber-400 font-semibold uppercase tracking-wide border-b border-amber-900/30 pb-1.5">
              <span>Rango Etario: {ageInfo.text}</span>
              <span>Pediatría/Familia</span>
            </div>

            {/* Milestones */}
            <div>
              <span className="text-[10px] font-bold text-amber-400 uppercase tracking-wider flex items-center gap-1 mb-1">
                <Milestone className="w-3.5 h-3.5 text-amber-400" /> Hitos Madurativos a Evaluar
              </span>
              {data?.alerts?.milestones && data.alerts.milestones.length > 0 ? (
                <ul className="list-disc list-inside space-y-1 text-[11px] text-slate-300 leading-relaxed pl-1">
                  {data.alerts.milestones.map((m, i) => (
                    <li key={i}>{m}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-[10px] text-slate-500 italic">No especificado para este rango.</p>
              )}
            </div>

            {/* Vaccines */}
            <div>
              <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-wider flex items-center gap-1 mb-1">
                <ShieldAlert className="w-3.5 h-3.5 text-indigo-400" /> Vacunación de Calendario
              </span>
              {data?.alerts?.vaccines && data.alerts.vaccines.length > 0 ? (
                <ul className="list-disc list-inside space-y-1 text-[11px] text-slate-300 leading-relaxed pl-1">
                  {data.alerts.vaccines.map((v, i) => (
                    <li key={i}>{v}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-[10px] text-slate-500 italic">No especificado para este rango.</p>
              )}
            </div>

            {/* Parenting / Nutrition tips */}
            <div>
              <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider block mb-1">
                Consejos de Crianza & Nutrición
              </span>
              {data?.alerts?.tips && data.alerts.tips.length > 0 ? (
                <ul className="space-y-1 text-[11px] text-slate-300 leading-relaxed">
                  {data.alerts.tips.map((tip, i) => (
                    <li key={i} className="flex items-start gap-1">
                      <span className="text-emerald-400">•</span>
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-[10px] text-slate-500 italic">No indicados.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
