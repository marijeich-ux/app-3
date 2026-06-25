/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { Sparkles, HeartPulse, User, Plus, FileText, ChevronRight, Check, AlertCircle, RefreshCw, MessageSquare } from "lucide-react";
import { Patient, ClinicalRecord, SkinLesionLog } from "./types";
import PatientSelector from "./components/PatientSelector";
import PatientHeader from "./components/PatientHeader";
import ClinicalRecordForm from "./components/ClinicalRecordForm";
import CopilotSidebar from "./components/CopilotSidebar";
import MultimodalScanner from "./components/MultimodalScanner";
import WhatsAppAndDiffusion from "./components/WhatsAppAndDiffusion";
import ConsultationHistory from "./components/ConsultationHistory";

export default function App() {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [selectedPatientId, setSelectedPatientId] = useState<string>("");
  const [loading, setLoading] = useState(true);

  // Active form inputs kept in App state so Copilot can read them and trigger reasoning
  const [reason, setReason] = useState("");
  const [currentIllness, setCurrentIllness] = useState("");
  const [physicalExam, setPhysicalExam] = useState("");
  const [prescriptions, setPrescriptions] = useState("");
  const [diagnosis, setDiagnosis] = useState("");

  // Communication mechanism to inject AI recommendations or OCR results directly back to forms
  const [insertedText, setInsertedText] = useState<{ field: string; text: string; append?: boolean } | null>(null);

  useEffect(() => {
    fetchPatients();
  }, []);

  const fetchPatients = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/patients");
      if (res.ok) {
        const data = await res.json();
        setPatients(data);
        if (data.length > 0) {
          setSelectedPatientId(data[0].id);
        }
      }
    } catch (e) {
      console.error("Error loading patients from database:", e);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectPatient = (id: string) => {
    setSelectedPatientId(id);
    // Reset active fields when changing patient to prevent contamination
    setReason("");
    setCurrentIllness("");
    setPhysicalExam("");
    setPrescriptions("");
    setDiagnosis("");
  };

  const handleAddPatient = async (newPatientData: Omit<Patient, "id" | "records">) => {
    try {
      const res = await fetch("/api/patients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newPatientData),
      });
      if (res.ok) {
        const createdPatient = await res.json();
        setPatients((prev) => [...prev, createdPatient]);
        setSelectedPatientId(createdPatient.id);
      }
    } catch (e) {
      console.error("Error adding patient:", e);
    }
  };

  const handleSaveRecord = async (recordData: Omit<ClinicalRecord, "id" | "date" | "patientId">) => {
    if (!selectedPatientId) return;

    try {
      const res = await fetch(`/api/patients/${selectedPatientId}/records`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(recordData),
      });

      if (res.ok) {
        const savedRecord = await res.json();
        // Update patients state with the new record
        setPatients((prev) =>
          prev.map((p) => {
            if (p.id === selectedPatientId) {
              return {
                ...p,
                records: [...(p.records || []), savedRecord],
              };
            }
            return p;
          })
        );

        // Clear local inputs
        setReason("");
        setCurrentIllness("");
        setPhysicalExam("");
        setPrescriptions("");
        setDiagnosis("");
      }
    } catch (e) {
      console.error("Error saving clinical record:", e);
    }
  };

  const handleAddSkinLesion = (lesion: SkinLesionLog) => {
    // Append skin lesion to the temporary active record skinLesions state or update the patient's records
    setPatients((prev) =>
      prev.map((p) => {
        if (p.id === selectedPatientId) {
          // Add to the latest record or create a record for it
          const records = [...(p.records || [])];
          if (records.length > 0) {
            const lastIdx = records.length - 1;
            records[lastIdx] = {
              ...records[lastIdx],
              skinLesions: [...(records[lastIdx].skinLesions || []), lesion],
            };
          }
          return { ...p, records };
        }
        return p;
      })
    );
  };

  const handleInsertTextFromCopilot = (field: string, text: string, append: boolean = true) => {
    setInsertedText({ field, text, append });
    // Keep local states in sync instantly as well
    if (field === "reason") {
      setReason((prev) => (append ? `${prev} ${text}`.trim() : text));
    } else if (field === "currentIllness") {
      setCurrentIllness((prev) => (append ? `${prev} ${text}`.trim() : text));
    } else if (field === "physicalExam") {
      setPhysicalExam((prev) => (append ? `${prev} ${text}`.trim() : text));
    } else if (field === "prescriptions") {
      setPrescriptions((prev) => (append ? `${prev} ${text}`.trim() : text));
    } else if (field === "diagnosis") {
      setDiagnosis((prev) => (append ? `${prev} ${text}`.trim() : text));
    }
  };

  const selectedPatient = patients.find((p) => p.id === selectedPatientId);

  return (
    <div className="min-h-screen bg-slate-100/50 flex flex-col font-sans">
      {/* Clinician Header Bar */}
      <header className="bg-slate-900 text-white shadow-md border-b border-indigo-950/20 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-600 rounded-lg shadow-sm">
              <HeartPulse className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 id="app-logo-title" className="text-base font-bold tracking-tight text-white flex items-center gap-2">
                Copiloto IA Clínico <span className="text-[10px] bg-indigo-500/20 text-indigo-300 font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">EHR PRO</span>
              </h1>
              <p className="text-[10px] text-slate-400">Sistema de Historias Clínicas para Pediatría y Medicina General</p>
            </div>
          </div>

          <div className="flex items-center gap-4 text-xs">
            <div className="hidden sm:flex items-center gap-2 bg-slate-800/80 px-3 py-1.5 rounded-lg border border-slate-800 text-slate-300">
              <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
              <span>Base de Datos Local (patients_db.json)</span>
            </div>
            <div className="flex items-center gap-1 text-slate-400">
              <span>Dr. Atencion Autónoma</span>
            </div>
          </div>
        </div>
      </header>

      {loading ? (
        <div className="flex-1 flex flex-col items-center justify-center gap-3">
          <RefreshCw className="w-8 h-8 text-indigo-600 animate-spin" />
          <span className="text-sm font-semibold text-slate-600">Cargando base de datos de pacientes...</span>
        </div>
      ) : (
        <main className="max-w-7xl mx-auto px-4 py-5 w-full flex-1 flex flex-col gap-5">
          {/* Patient Selector and Registry Form */}
          <PatientSelector
            patients={patients}
            selectedPatientId={selectedPatientId}
            onSelectPatient={handleSelectPatient}
            onAddPatient={handleAddPatient}
          />

          {selectedPatient ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Left Column: Standard Clinician Form & Patient Histories */}
              <div className="lg:col-span-7 space-y-4">
                {/* Visual Summary and Clinical background of selected patient */}
                <PatientHeader patient={selectedPatient} />

                {/* Multimodal Digital Scanner (OCR + Vision study upload) */}
                <MultimodalScanner
                  patient={selectedPatient}
                  onInsertText={handleInsertTextFromCopilot}
                  onAddSkinLesion={handleAddSkinLesion}
                />

                {/* Active Consultation sheet */}
                <ClinicalRecordForm
                  patient={selectedPatient}
                  onSaveRecord={handleSaveRecord}
                  insertedText={insertedText}
                  onClearInsertedText={() => setInsertedText(null)}
                />

                {/* Consultation historical entries */}
                <ConsultationHistory patient={selectedPatient} />
              </div>

              {/* Right Column: AI Sidebar Assistances (Differential Diagnoses, Alerts, Communication outputs) */}
              <div className="lg:col-span-5 space-y-4 lg:sticky lg:top-[74px]">
                {/* Active AI Reasoning Copilot Sidebar */}
                <CopilotSidebar
                  patient={selectedPatient}
                  reason={reason}
                  currentIllness={currentIllness}
                  physicalExam={physicalExam}
                  onInsertText={handleInsertTextFromCopilot}
                />

                {/* WhatsApp message automation drafts and marketing contents creator */}
                <WhatsAppAndDiffusion
                  patient={selectedPatient}
                  prescriptions={prescriptions}
                  diagnosis={diagnosis}
                />
              </div>
            </div>
          ) : (
            <div className="text-center py-16 bg-white border border-slate-200 rounded-xl p-8 shadow-sm">
              <User className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <h3 className="text-lg font-bold text-slate-800 mb-1">Ningún Paciente Registrado</h3>
              <p className="text-sm text-slate-500 mb-4">Registre un nuevo paciente en la sección superior para comenzar la consulta médica.</p>
            </div>
          )}
        </main>
      )}

      {/* Footer Bar */}
      <footer className="bg-slate-900 text-slate-400 text-xs py-5 mt-auto border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <HeartPulse className="w-4 h-4 text-indigo-500" />
            <span>Copiloto de IA para EHR • Módulo Clínico Autónomo</span>
          </div>
          <div className="flex items-center gap-3">
            <span>Cumple con normativas de anonimización pre-consulta.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
