/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { Clock, Calendar, ChevronDown, ChevronUp, FileText, ClipboardList } from "lucide-react";
import { Patient, ClinicalRecord } from "../types";

interface ConsultationHistoryProps {
  patient: Patient;
}

export default function ConsultationHistory({ patient }: ConsultationHistoryProps) {
  const [expandedRecordId, setExpandedRecordId] = useState<string | null>(null);

  const records = patient.records || [];

  const toggleExpand = (id: string) => {
    if (expandedRecordId === id) {
      setExpandedRecordId(null);
    } else {
      setExpandedRecordId(id);
    }
  };

  return (
    <div id="consultation-history-card" className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
      <div className="flex items-center gap-2 border-b border-slate-100 pb-3 mb-4">
        <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
          <Clock className="w-5 h-5" />
        </div>
        <div>
          <h3 className="font-bold text-slate-800 text-sm">Historial de Consultas</h3>
          <p className="text-[11px] text-slate-500">
            Histórico cronológico de atenciones ({records.length} registradas)
          </p>
        </div>
      </div>

      {records.length === 0 ? (
        <div className="py-8 text-center text-xs text-slate-400 italic">
          No hay consultas previas cargadas para este paciente. Las consultas que guarde aparecerán aquí.
        </div>
      ) : (
        <div className="space-y-2.5">
          {/* Sorted descending by date */}
          {[...records].reverse().map((record) => {
            const isExpanded = expandedRecordId === record.id;
            return (
              <div
                key={record.id}
                className={`border rounded-xl transition-all ${
                  isExpanded ? "border-indigo-200 bg-indigo-50/5" : "border-slate-100 bg-white hover:bg-slate-50/50"
                }`}
              >
                {/* Accordion Trigger Header */}
                <button
                  onClick={() => toggleExpand(record.id)}
                  className="w-full px-4 py-3 text-left flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="p-1.5 bg-slate-100 text-slate-500 rounded">
                      <Calendar className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-indigo-700 font-mono mb-0.5">
                        {record.date}
                      </div>
                      <div className="text-sm font-semibold text-slate-800 truncate">
                        {record.reason}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-[11px] bg-slate-100 text-slate-700 px-2 py-0.5 rounded font-medium border border-slate-200">
                      Diag: {record.diagnosis || "No indicado"}
                    </span>
                    {isExpanded ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
                  </div>
                </button>

                {/* Expanded Details Body */}
                {isExpanded && (
                  <div className="px-4 pb-4 border-t border-slate-100 pt-3 space-y-3 text-xs text-slate-700 bg-slate-50/30 rounded-b-xl">
                    {/* Vital signs block */}
                    {record.vitalSigns && (
                      <div className="bg-white rounded-lg p-3 border border-slate-100 grid grid-cols-2 sm:grid-cols-6 gap-2">
                        {record.vitalSigns.weight && (
                          <div>
                            <span className="text-[9px] uppercase font-bold text-slate-400 block">Peso</span>
                            <span className="font-semibold text-slate-800">{record.vitalSigns.weight} kg</span>
                          </div>
                        )}
                        {record.vitalSigns.height && (
                          <div>
                            <span className="text-[9px] uppercase font-bold text-slate-400 block">Talla</span>
                            <span className="font-semibold text-slate-800">{record.vitalSigns.height} cm</span>
                          </div>
                        )}
                        {record.vitalSigns.imc && (
                          <div>
                            <span className="text-[9px] uppercase font-bold text-slate-400 block">IMC</span>
                            <span className="font-semibold text-slate-800 font-mono">{record.vitalSigns.imc}</span>
                          </div>
                        )}
                        {record.vitalSigns.temperature && (
                          <div>
                            <span className="text-[9px] uppercase font-bold text-slate-400 block">Temp.</span>
                            <span className="font-semibold text-slate-800">{record.vitalSigns.temperature} °C</span>
                          </div>
                        )}
                        {record.vitalSigns.heartRate && (
                          <div>
                            <span className="text-[9px] uppercase font-bold text-slate-400 block">FC</span>
                            <span className="font-semibold text-slate-800">{record.vitalSigns.heartRate} bpm</span>
                          </div>
                        )}
                        {record.vitalSigns.bloodPressure && (
                          <div>
                            <span className="text-[9px] uppercase font-bold text-slate-400 block">PA</span>
                            <span className="font-semibold text-slate-800">{record.vitalSigns.bloodPressure}</span>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Sickness Details */}
                    {record.currentIllness && (
                      <div>
                        <span className="text-[10px] font-bold uppercase text-slate-500 block mb-0.5">Enfermedad Actual / Sintomatología</span>
                        <p className="bg-white p-2.5 rounded-lg border border-slate-150 leading-relaxed text-slate-700">
                          {record.currentIllness}
                        </p>
                      </div>
                    )}

                    {/* Physical Exam */}
                    {record.physicalExam && (
                      <div>
                        <span className="text-[10px] font-bold uppercase text-slate-500 block mb-0.5">Examen Físico</span>
                        <p className="bg-white p-2.5 rounded-lg border border-slate-150 leading-relaxed text-slate-700">
                          {record.physicalExam}
                        </p>
                      </div>
                    )}

                    {/* Studies */}
                    {record.studiesPerformed && (
                      <div>
                        <span className="text-[10px] font-bold uppercase text-slate-500 block mb-0.5">Estudios Realizados</span>
                        <p className="bg-white p-2.5 rounded-lg border border-slate-150 leading-relaxed text-slate-700 whitespace-pre-line font-mono text-[11px]">
                          {record.studiesPerformed}
                        </p>
                      </div>
                    )}

                    {/* Prescriptions */}
                    {record.prescriptions && (
                      <div>
                        <span className="text-[10px] font-bold uppercase text-slate-500 block mb-0.5">Prescripciones & Tratamiento</span>
                        <p className="bg-white p-2.5 rounded-lg border border-emerald-100 text-emerald-800 bg-emerald-50/20 font-medium leading-relaxed whitespace-pre-line">
                          {record.prescriptions}
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
