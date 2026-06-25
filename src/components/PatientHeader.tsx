/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { User, ShieldAlert, Baby, Calendar, Phone, Activity } from "lucide-react";
import { Patient } from "../types";

interface PatientHeaderProps {
  patient: Patient;
}

export function calculateExactAge(birthDateStr: string): { years: number; months: number; days: number; text: string } {
  if (!birthDateStr) return { years: 0, months: 0, days: 0, text: "No especificada" };
  
  const birthDate = new Date(birthDateStr);
  const today = new Date();
  
  let years = today.getFullYear() - birthDate.getFullYear();
  let months = today.getMonth() - birthDate.getMonth();
  let days = today.getDate() - birthDate.getDate();

  if (days < 0) {
    months--;
    // Get days in previous month
    const prevMonth = new Date(today.getFullYear(), today.getMonth(), 0);
    days += prevMonth.getDate();
  }

  if (months < 0) {
    years--;
    months += 12;
  }

  const parts: string[] = [];
  if (years > 0) {
    parts.push(`${years} ${years === 1 ? "año" : "años"}`);
  }
  if (months > 0) {
    parts.push(`${months} ${months === 1 ? "mes" : "meses"}`);
  }
  if (days > 0 || parts.length === 0) {
    parts.push(`${days} ${days === 1 ? "día" : "días"}`);
  }

  return {
    years,
    months,
    days,
    text: parts.join(", ")
  };
}

export default function PatientHeader({ patient }: PatientHeaderProps) {
  const ageInfo = calculateExactAge(patient.birthDate);
  const [activeTab, setActiveTab] = useState<"resumen" | "perinatal" | "clinicos">("resumen");

  return (
    <div id="patient-header-container" className="bg-gradient-to-r from-slate-50 to-indigo-50/20 rounded-xl border border-slate-200/80 shadow-sm p-4 mb-4">
      {/* Primary Details Row */}
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className={`p-3 rounded-full ${patient.sex === "M" ? "bg-blue-100 text-blue-700" : "bg-pink-100 text-pink-700"}`}>
            <User className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 id="active-patient-name" className="text-xl font-bold text-slate-800">
                {patient.name} {patient.lastName}
              </h1>
              <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider ${
                patient.sex === "M" ? "bg-blue-50 text-blue-600 border border-blue-100" : "bg-pink-50 text-pink-600 border border-pink-100"
              }`}>
                {patient.sex === "M" ? "Masc" : "Fem"}
              </span>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                DNI: {patient.dni}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-x-4 gap-y-1 mt-1.5 text-xs text-slate-600">
              <span className="flex items-center gap-1.5 font-medium text-slate-800">
                <Calendar className="w-3.5 h-3.5 text-indigo-500" />
                <span className="text-slate-400">Edad exacta:</span> {ageInfo.text}
              </span>
              <span className="flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-teal-500" />
                <span className="text-slate-400">Contacto:</span> {patient.phone}
              </span>
              <span className="flex items-center gap-1.5">
                <span className="text-slate-400">Tutor:</span> {patient.parentName || "No indicado"}
              </span>
            </div>
          </div>
        </div>

        {/* Mini Tab Selectors for Background Details */}
        <div className="flex bg-slate-100 rounded-lg p-0.5 text-xs self-stretch lg:self-auto">
          <button
            onClick={() => setActiveTab("resumen")}
            className={`flex-1 lg:flex-initial px-3 py-1.5 rounded-md font-medium transition-all ${
              activeTab === "resumen" ? "bg-white text-slate-800 shadow-sm" : "text-slate-500 hover:text-slate-800"
            }`}
          >
            Resumen
          </button>
          {ageInfo.years < 12 && (
            <button
              onClick={() => setActiveTab("perinatal")}
              className={`flex-1 lg:flex-initial px-3 py-1.5 rounded-md font-medium transition-all ${
                activeTab === "perinatal" ? "bg-white text-slate-800 shadow-sm" : "text-slate-500 hover:text-slate-800"
              }`}
            >
              Perinatales
            </button>
          )}
          <button
            onClick={() => setActiveTab("clinicos")}
            className={`flex-1 lg:flex-initial px-3 py-1.5 rounded-md font-medium transition-all ${
              activeTab === "clinicos" ? "bg-white text-slate-800 shadow-sm" : "text-slate-500 hover:text-slate-800"
            }`}
          >
            Antecedentes
          </button>
        </div>
      </div>

      {/* Tabs Content Card */}
      <div className="mt-3.5 bg-white border border-slate-200/60 rounded-lg p-3 text-xs text-slate-700">
        {activeTab === "resumen" && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="border-r border-slate-100 pr-2">
              <span className="font-bold text-slate-500 uppercase text-[10px] tracking-wider block mb-1">
                Alergias & Alertas
              </span>
              {patient.personal.allergies ? (
                <div className="flex items-start gap-1.5 text-red-700 bg-red-50/50 p-2 rounded-lg border border-red-100">
                  <ShieldAlert className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                  <span className="font-medium">{patient.personal.allergies}</span>
                </div>
              ) : (
                <span className="text-slate-400 italic">No registra alergias conocidas.</span>
              )}
            </div>

            <div className="border-r border-slate-100 px-2">
              <span className="font-bold text-slate-500 uppercase text-[10px] tracking-wider block mb-1">
                Enfermedades Crónicas / Patologías
              </span>
              {patient.personal.chronicIllnesses ? (
                <div className="flex items-start gap-1.5 text-indigo-700 bg-indigo-50/50 p-2 rounded-lg border border-indigo-100">
                  <Activity className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
                  <span>{patient.personal.chronicIllnesses}</span>
                </div>
              ) : (
                <span className="text-slate-400 italic">Sin patologías crónicas registradas.</span>
              )}
            </div>

            <div className="pl-2">
              <span className="font-bold text-slate-500 uppercase text-[10px] tracking-wider block mb-1">
                Última Consulta
              </span>
              {patient.records && patient.records.length > 0 ? (
                <div>
                  <div className="font-semibold text-slate-800">
                    {patient.records[patient.records.length - 1].reason}
                  </div>
                  <div className="text-slate-400 mt-0.5">
                    Diagnóstico: {patient.records[patient.records.length - 1].diagnosis}
                  </div>
                  <div className="text-[10px] font-mono mt-1 text-slate-400">
                    Fecha: {patient.records[patient.records.length - 1].date}
                  </div>
                </div>
              ) : (
                <span className="text-slate-400 italic">Primera consulta en este sistema.</span>
              )}
            </div>
          </div>
        )}

        {activeTab === "perinatal" && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="flex items-center gap-2 bg-slate-50 p-2 rounded-lg">
              <Baby className="w-4 h-4 text-indigo-500" />
              <div>
                <span className="text-slate-400 block text-[9px] uppercase font-bold">Peso al Nacer</span>
                <span className="font-semibold text-slate-800">{patient.perinatal.birthWeight ? `${patient.perinatal.birthWeight} kg` : "N/D"}</span>
              </div>
            </div>
            <div className="flex items-center gap-2 bg-slate-50 p-2 rounded-lg">
              <Calendar className="w-4 h-4 text-indigo-500" />
              <div>
                <span className="text-slate-400 block text-[9px] uppercase font-bold">Semanas Gestación</span>
                <span className="font-semibold text-slate-800">{patient.perinatal.gestationalWeeks ? `${patient.perinatal.gestationalWeeks} semanas` : "N/D"}</span>
              </div>
            </div>
            <div className="flex items-center gap-2 bg-slate-50 p-2 rounded-lg">
              <span className="text-indigo-500 text-sm font-bold block shrink-0">P</span>
              <div>
                <span className="text-slate-400 block text-[9px] uppercase font-bold">Tipo Parto</span>
                <span className="font-semibold text-slate-800">{patient.perinatal.deliveryType || "N/D"}</span>
              </div>
            </div>
            <div className="bg-slate-50 p-2 rounded-lg md:col-span-1">
              <span className="text-slate-400 block text-[9px] uppercase font-bold">Complicaciones</span>
              <span className="font-medium text-slate-700">{patient.perinatal.complications || "Ninguna registrada."}</span>
            </div>
          </div>
        )}

        {activeTab === "clinicos" && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <span className="text-slate-400 block text-[9px] uppercase font-bold mb-1">Cirugías Previas</span>
              <p className="font-medium text-slate-700">{patient.personal.previousSurgeries || "Ninguna."}</p>
            </div>
            <div>
              <span className="text-slate-400 block text-[9px] uppercase font-bold mb-1">Antecedentes Familiares</span>
              <p className="font-medium text-slate-700">{patient.personal.familyHistory || "Ninguno de relevancia."}</p>
            </div>
            <div>
              <span className="text-slate-400 block text-[9px] uppercase font-bold mb-1">Historial del Paciente</span>
              <p className="font-medium text-slate-700">D.N.I.: {patient.dni} | {patient.sex === "M" ? "Sexo: Masculino" : "Sexo: Femenino"}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
