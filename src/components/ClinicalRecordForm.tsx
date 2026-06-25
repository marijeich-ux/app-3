/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { Activity, Clipboard, Save, Sparkles, Send, CheckCircle } from "lucide-react";
import { ClinicalRecord, Patient, VitalSigns } from "../types";
import { SpeechToTextButton } from "./SpeechToText";

interface ClinicalRecordFormProps {
  patient: Patient;
  onSaveRecord: (record: Omit<ClinicalRecord, "id" | "date" | "patientId">) => void;
  insertedText: { field: string; text: string; append?: boolean } | null;
  onClearInsertedText: () => void;
}

export default function ClinicalRecordForm({
  patient,
  onSaveRecord,
  insertedText,
  onClearInsertedText,
}: ClinicalRecordFormProps) {
  // Main form fields
  const [reason, setReason] = useState("");
  const [currentIllness, setCurrentIllness] = useState("");
  const [physicalExam, setPhysicalExam] = useState("");
  const [studiesPerformed, setStudiesPerformed] = useState("");
  const [prescriptions, setPrescriptions] = useState("");
  const [diagnosis, setDiagnosis] = useState("");

  // Vital Signs
  const [weight, setWeight] = useState("");
  const [height, setHeight] = useState("");
  const [temperature, setTemperature] = useState("");
  const [heartRate, setHeartRate] = useState("");
  const [respRate, setRespRate] = useState("");
  const [bloodPressure, setBloodPressure] = useState("");
  const [imc, setImc] = useState("");

  const [isSavedSuccessfully, setIsSavedSuccessfully] = useState(false);

  // Trigger auto-calculation of IMC
  useEffect(() => {
    const w = parseFloat(weight);
    const h = parseFloat(height) / 100; // convert cm to meters
    if (w > 0 && h > 0) {
      const calculatedImc = (w / (h * h)).toFixed(1);
      setImc(calculatedImc);
    } else {
      setImc("");
    }
  }, [weight, height]);

  // Handle outside insertions from OCR / Copilot sidebar
  useEffect(() => {
    if (insertedText) {
      const { field, text, append } = insertedText;
      switch (field) {
        case "reason":
          setReason((prev) => (append ? `${prev} ${text}`.trim() : text));
          break;
        case "currentIllness":
          setCurrentIllness((prev) => (append ? `${prev} ${text}`.trim() : text));
          break;
        case "physicalExam":
          setPhysicalExam((prev) => (append ? `${prev} ${text}`.trim() : text));
          break;
        case "studiesPerformed":
          setStudiesPerformed((prev) => (append ? `${prev} ${text}`.trim() : text));
          break;
        case "prescriptions":
          setPrescriptions((prev) => (append ? `${prev} ${text}`.trim() : text));
          break;
        case "diagnosis":
          setDiagnosis((prev) => (append ? `${prev} ${text}`.trim() : text));
          break;
        case "vitals_weight":
          setWeight(text);
          break;
        case "vitals_height":
          setHeight(text);
          break;
        default:
          break;
      }
      // Consume the action
      onClearInsertedText();
    }
  }, [insertedText, onClearInsertedText]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason) {
      alert("Por favor ingrese al menos el Motivo de Consulta.");
      return;
    }

    onSaveRecord({
      reason,
      currentIllness,
      vitalSigns: {
        weight,
        height,
        temperature,
        heartRate,
        respRate,
        bloodPressure,
        imc: imc || undefined,
      },
      physicalExam,
      studiesPerformed,
      prescriptions,
      diagnosis,
    });

    // Clear form
    setReason("");
    setCurrentIllness("");
    setPhysicalExam("");
    setStudiesPerformed("");
    setPrescriptions("");
    setDiagnosis("");
    setWeight("");
    setHeight("");
    setTemperature("");
    setHeartRate("");
    setRespRate("");
    setBloodPressure("");
    setImc("");

    setIsSavedSuccessfully(true);
    setTimeout(() => {
      setIsSavedSuccessfully(false);
    }, 4000);
  };

  // Helper to load draft data (to quickly populate a mockup or see changes)
  const handleLoadSample = () => {
    setReason("Fiebre y tos de 3 días de evolución");
    setCurrentIllness("Paciente de 4 meses de edad es traído por su madre por presentar fiebre de hasta 38.5°C controlada con paracetamol, acompañado de tos húmeda persistente, congestión nasal leve y leve rinitis. No refiere rechazo alimentario ni vómitos.");
    setWeight("6.200");
    setHeight("62");
    setTemperature("38.2");
    setHeartRate("128");
    setRespRate("38");
    setBloodPressure("80/55");
    setPhysicalExam("Faringe congestiva con mucosidad posterior. Auscultación pulmonar con roncus diseminados bilateralmente, sin tiraje subcostal evidente en el momento. Otoscopia normal.");
    setStudiesPerformed("Ninguno previo.");
    setPrescriptions("Paracetamol gotas (10%): 6 gotas cada 6 horas condicionado a fiebre >38°C. Baños tibios. Hidratación frecuente. Control médico en 48hs.");
    setDiagnosis("Infección de Vías Respiratorias Altas / Síndrome Febril Agudo");
  };

  return (
    <div id="clinical-record-form-card" className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
      <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
        <div className="flex items-center gap-2">
          <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
            <Clipboard className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-slate-800 text-base">Consulta Actual</h3>
            <p className="text-xs text-slate-500">Registre la atención clínica y signos vitales</p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleLoadSample}
          className="text-xs text-indigo-600 font-semibold bg-indigo-50/60 hover:bg-indigo-100/60 px-3 py-1.5 rounded-lg border border-indigo-100 transition-colors"
        >
          Cargar Consulta de Prueba
        </button>
      </div>

      {isSavedSuccessfully && (
        <div className="mb-4 p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg text-xs flex items-center gap-2 animate-fade-in">
          <CheckCircle className="w-4 h-4 text-emerald-500 shrink-0" />
          <span>¡La historia clínica del paciente ha sido guardada con éxito en la base de datos!</span>
        </div>
      )}

      <form id="active-consultation-form" onSubmit={handleSubmit}>
        {/* Motivo de Consulta */}
        <div className="mb-4">
          <div className="flex items-center justify-between mb-1">
            <label className="block text-xs font-bold uppercase text-slate-600 tracking-wider">
              Motivo de Consulta *
            </label>
            <SpeechToTextButton
              field="reason"
              onTranscript={(text) => setReason((p) => `${p} ${text}`.trim())}
              onParsed={(text) => setReason(text)}
            />
          </div>
          <input
            id="input-reason"
            type="text"
            required
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="ej. Fiebre alta y dificultad para respirar de inicio agudo..."
            className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-slate-50/30"
          />
        </div>

        {/* Enfermedad Actual */}
        <div className="mb-4">
          <div className="flex items-center justify-between mb-1">
            <label className="block text-xs font-bold uppercase text-slate-600 tracking-wider">
              Enfermedad Actual / Sintomatología
            </label>
            <SpeechToTextButton
              field="currentIllness"
              onTranscript={(text) => setCurrentIllness((p) => `${p} ${text}`.trim())}
              onParsed={(text) => setCurrentIllness(text)}
            />
          </div>
          <textarea
            id="input-current-illness"
            rows={3}
            value={currentIllness}
            onChange={(e) => setCurrentIllness(e.target.value)}
            placeholder="Describe detalladamente el cuadro clínico (duración, evolución, síntomas acompañantes)..."
            className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-slate-50/30 resize-y"
          />
        </div>

        {/* Signos Vitales Form */}
        <div className="mb-5 bg-slate-50/60 rounded-xl p-4 border border-slate-200/50">
          <h4 className="text-xs font-bold uppercase text-slate-700 tracking-wider mb-3 flex items-center gap-1.5">
            <Activity className="w-4 h-4 text-indigo-500" />
            Signos Vitales & Antropometría
          </h4>
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-4 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Peso (kg)</label>
              <input
                id="input-vitals-weight"
                type="text"
                placeholder="ej. 12.5"
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
                className="w-full px-2.5 py-1.5 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Talla (cm)</label>
              <input
                id="input-vitals-height"
                type="text"
                placeholder="ej. 88"
                value={height}
                onChange={(e) => setHeight(e.target.value)}
                className="w-full px-2.5 py-1.5 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">IMC (Auto)</label>
              <input
                type="text"
                disabled
                placeholder="Calculado"
                value={imc}
                className="w-full px-2.5 py-1.5 text-sm border border-slate-200 rounded-lg bg-slate-100 font-mono text-slate-600 cursor-not-allowed"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Temp. (°C)</label>
              <input
                type="text"
                placeholder="ej. 37.8"
                value={temperature}
                onChange={(e) => setTemperature(e.target.value)}
                className="w-full px-2.5 py-1.5 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">F. Cardíaca (bpm)</label>
              <input
                type="text"
                placeholder="ej. 110"
                value={heartRate}
                onChange={(e) => setHeartRate(e.target.value)}
                className="w-full px-2.5 py-1.5 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">F. Resp (rpm)</label>
              <input
                type="text"
                placeholder="ej. 28"
                value={respRate}
                onChange={(e) => setRespRate(e.target.value)}
                className="w-full px-2.5 py-1.5 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>
            <div className="col-span-2">
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Presión Arterial (mmHg)</label>
              <input
                type="text"
                placeholder="ej. 90/60"
                value={bloodPressure}
                onChange={(e) => setBloodPressure(e.target.value)}
                className="w-full px-2.5 py-1.5 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>
          </div>
        </div>

        {/* Examen Físico */}
        <div className="mb-4">
          <div className="flex items-center justify-between mb-1">
            <label className="block text-xs font-bold uppercase text-slate-600 tracking-wider">
              Examen Físico (Hallazgos Clínicos)
            </label>
            <SpeechToTextButton
              field="physicalExam"
              onTranscript={(text) => setPhysicalExam((p) => `${p} ${text}`.trim())}
              onParsed={(text) => setPhysicalExam(text)}
            />
          </div>
          <textarea
            id="input-physical-exam"
            rows={3}
            value={physicalExam}
            onChange={(e) => setPhysicalExam(e.target.value)}
            placeholder="Ingrese los hallazgos positivos y negativos del examen físico..."
            className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-slate-50/30 resize-y"
          />
        </div>

        {/* Estudios Realizados */}
        <div className="mb-4">
          <div className="flex items-center justify-between mb-1">
            <label className="block text-xs font-bold uppercase text-slate-600 tracking-wider">
              Estudios Realizados / Laboratorios
            </label>
            <SpeechToTextButton
              field="studiesPerformed"
              onTranscript={(text) => setStudiesPerformed((p) => `${p} ${text}`.trim())}
              onParsed={(text) => setStudiesPerformed(text)}
            />
          </div>
          <textarea
            id="input-studies-performed"
            rows={2}
            value={studiesPerformed}
            onChange={(e) => setStudiesPerformed(e.target.value)}
            placeholder="Informes de radiografía, ecografía, hemograma o resultados OCR..."
            className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-slate-50/30 resize-y"
          />
        </div>

        {/* Tratamientos y Prescripciones */}
        <div className="mb-4">
          <div className="flex items-center justify-between mb-1">
            <div className="flex items-center gap-1">
              <label className="block text-xs font-bold uppercase text-slate-600 tracking-wider">
                Prescripciones / Tratamiento
              </label>
              <span className="text-[9px] bg-indigo-100 text-indigo-700 px-1.5 py-0.5 rounded font-mono font-medium">Tratamiento IA</span>
            </div>
            <SpeechToTextButton
              field="prescriptions"
              onTranscript={(text) => setPrescriptions((p) => `${p} ${text}`.trim())}
              onParsed={(text) => setPrescriptions(text)}
            />
          </div>
          <textarea
            id="input-prescriptions"
            rows={3}
            value={prescriptions}
            onChange={(e) => setPrescriptions(e.target.value)}
            placeholder="Medicamento, dosis, frecuencia y duración del tratamiento..."
            className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-slate-50/30 resize-y"
          />
          <span className="text-[10px] text-slate-400 mt-1 block">
            Dicta diciendo: <strong className="text-indigo-600">"Tratamiento IA amoxicilina..."</strong> para extraer y estructurar automáticamente con IA.
          </span>
        </div>

        {/* Diagnóstico */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-1">
            <label className="block text-xs font-bold uppercase text-slate-600 tracking-wider">
              Diagnóstico Definitivo / Presuntivo
            </label>
            <SpeechToTextButton
              field="diagnosis"
              onTranscript={(text) => setDiagnosis((p) => `${p} ${text}`.trim())}
              onParsed={(text) => setDiagnosis(text)}
            />
          </div>
          <input
            id="input-diagnosis"
            type="text"
            value={diagnosis}
            onChange={(e) => setDiagnosis(e.target.value)}
            placeholder="CIE-10 o diagnóstico principal..."
            className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-slate-50/30"
          />
        </div>

        {/* Buttons */}
        <div className="flex items-center justify-between border-t border-slate-100 pt-4">
          <span className="text-xs text-slate-400 flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
            <span>El Copiloto IA se actualiza al escribir</span>
          </span>
          <button
            type="submit"
            className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-medium text-sm px-5 py-2.5 rounded-lg shadow-sm shadow-indigo-100 transition-all"
          >
            <Save className="w-4 h-4" /> Guardar Consulta
          </button>
        </div>
      </form>
    </div>
  );
}
