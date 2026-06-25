/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { Search, UserPlus, Users, Plus, Shield } from "lucide-react";
import { Patient } from "../types";

interface PatientSelectorProps {
  patients: Patient[];
  selectedPatientId: string;
  onSelectPatient: (id: string) => void;
  onAddPatient: (patient: Omit<Patient, "id" | "records">) => void;
}

export default function PatientSelector({
  patients,
  selectedPatientId,
  onSelectPatient,
  onAddPatient,
}: PatientSelectorProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [isAdding, setIsAdding] = useState(false);

  // New Patient Form State
  const [name, setName] = useState("");
  const [lastName, setLastName] = useState("");
  const [dni, setDni] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [sex, setSex] = useState<"M" | "F" | "">("");
  const [phone, setPhone] = useState("");
  const [parentName, setParentName] = useState("");

  // Prenatal/Personal history
  const [birthWeight, setBirthWeight] = useState("");
  const [gestationalWeeks, setGestationalWeeks] = useState("");
  const [deliveryType, setDeliveryType] = useState<"Vaginal" | "Cesárea" | "">("");
  const [complications, setComplications] = useState("");
  const [allergies, setAllergies] = useState("");
  const [chronicIllnesses, setChronicIllnesses] = useState("");
  const [previousSurgeries, setPreviousSurgeries] = useState("");
  const [familyHistory, setFamilyHistory] = useState("");

  const filteredPatients = patients.filter((p) => {
    const fullName = `${p.name} ${p.lastName}`.toLowerCase();
    const searchLower = searchTerm.toLowerCase();
    return fullName.includes(searchLower) || p.dni.includes(searchTerm);
  });

  const selectedPatient = patients.find((p) => p.id === selectedPatientId);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !lastName || !dni || !birthDate || !sex) {
      alert("Por favor complete todos los campos obligatorios (*)");
      return;
    }

    onAddPatient({
      name,
      lastName,
      dni,
      birthDate,
      sex,
      phone,
      parentName,
      perinatal: {
        birthWeight,
        gestationalWeeks,
        deliveryType,
        complications,
      },
      personal: {
        allergies,
        chronicIllnesses,
        previousSurgeries,
        familyHistory,
      },
    });

    // Reset Form
    setName("");
    setLastName("");
    setDni("");
    setBirthDate("");
    setSex("");
    setPhone("");
    setParentName("");
    setBirthWeight("");
    setGestationalWeeks("");
    setDeliveryType("");
    setComplications("");
    setAllergies("");
    setChronicIllnesses("");
    setPreviousSurgeries("");
    setFamilyHistory("");
    setIsAdding(false);
  };

  return (
    <div id="patient-selector-container" className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 mb-4">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-4">
        <div className="flex items-center gap-2">
          <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <h2 id="patient-selector-title" className="text-lg font-semibold text-slate-800">
              Expediente del Paciente
            </h2>
            <p className="text-xs text-slate-500">Seleccione un paciente o registre uno nuevo</p>
          </div>
        </div>

        <button
          id="btn-new-patient"
          onClick={() => setIsAdding(!isAdding)}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition-all ${
            isAdding
              ? "bg-slate-100 text-slate-700 hover:bg-slate-200"
              : "bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm shadow-indigo-100"
          }`}
        >
          {isAdding ? "Cancelar Registro" : "Registrar Nuevo Paciente"}
          {!isAdding && <UserPlus className="w-4 h-4" />}
        </button>
      </div>

      {!isAdding ? (
        <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              id="patient-search-input"
              type="text"
              placeholder="Buscar paciente por Nombre, Apellido o D.N.I..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-slate-50/50"
            />
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1 md:pb-0 scrollbar-none">
            {filteredPatients.map((p) => (
              <button
                key={p.id}
                id={`patient-tab-${p.id}`}
                onClick={() => onSelectPatient(p.id)}
                className={`px-3 py-2 text-xs font-medium rounded-lg whitespace-nowrap transition-all border ${
                  selectedPatientId === p.id
                    ? "bg-indigo-50 text-indigo-700 border-indigo-200 shadow-sm"
                    : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                }`}
              >
                {p.name} {p.lastName} <span className="text-slate-400">({p.dni})</span>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <form id="new-patient-form" onSubmit={handleSubmit} className="border-t border-slate-100 pt-4 mt-2">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Nombre *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="ej. Mateo"
                className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-lg focus:ring-1 focus:ring-indigo-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Apellido *</label>
              <input
                type="text"
                required
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                placeholder="ej. Benítez"
                className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-lg focus:ring-1 focus:ring-indigo-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">D.N.I. *</label>
              <input
                type="text"
                required
                value={dni}
                onChange={(e) => setDni(e.target.value)}
                placeholder="ej. 54.891.221"
                className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-lg focus:ring-1 focus:ring-indigo-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Fecha Nacimiento *</label>
              <input
                type="date"
                required
                value={birthDate}
                onChange={(e) => setBirthDate(e.target.value)}
                className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-lg focus:ring-1 focus:ring-indigo-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Sexo Biológico *</label>
              <select
                required
                value={sex}
                onChange={(e) => setSex(e.target.value as "M" | "F" | "")}
                className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-lg focus:ring-1 focus:ring-indigo-500 focus:outline-none bg-white"
              >
                <option value="">Seleccione...</option>
                <option value="M">Masculino</option>
                <option value="F">Femenino</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Familiar / Tutor (Opcional)</label>
              <input
                type="text"
                value={parentName}
                onChange={(e) => setParentName(e.target.value)}
                placeholder="ej. Laura Benítez (Madre)"
                className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-lg focus:ring-1 focus:ring-indigo-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Teléfono Móvil (WhatsApp) *</label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="ej. +5491123456789"
                className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-lg focus:ring-1 focus:ring-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="border-t border-slate-100 pt-4 mt-2">
            <h4 className="text-xs font-bold uppercase text-indigo-600 tracking-wide mb-3 flex items-center gap-1">
              <span>Antecedentes Perinatales</span>
              <span className="text-[10px] text-slate-400 font-normal italic">(Pediatría)</span>
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Peso al nacer (kg)</label>
                <input
                  type="text"
                  value={birthWeight}
                  onChange={(e) => setBirthWeight(e.target.value)}
                  placeholder="ej. 3.250"
                  className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-lg focus:ring-1 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Semanas Gestación</label>
                <input
                  type="text"
                  value={gestationalWeeks}
                  onChange={(e) => setGestationalWeeks(e.target.value)}
                  placeholder="ej. 39"
                  className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-lg focus:ring-1 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Tipo de Parto</label>
                <select
                  value={deliveryType}
                  onChange={(e) => setDeliveryType(e.target.value as "Vaginal" | "Cesárea" | "")}
                  className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-lg focus:ring-1 focus:ring-indigo-500 bg-white"
                >
                  <option value="">Seleccione...</option>
                  <option value="Vaginal">Vaginal</option>
                  <option value="Cesárea">Cesárea</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Complicaciones</label>
                <input
                  type="text"
                  value={complications}
                  onChange={(e) => setComplications(e.target.value)}
                  placeholder="ej. Ninguna"
                  className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-lg focus:ring-1 focus:ring-indigo-500"
                />
              </div>
            </div>
          </div>

          <div className="border-t border-slate-100 pt-4">
            <h4 className="text-xs font-bold uppercase text-indigo-600 tracking-wide mb-3">
              Antecedentes Personales y Clínicos
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Alergias Conocidas</label>
                <input
                  type="text"
                  value={allergies}
                  onChange={(e) => setAllergies(e.target.value)}
                  placeholder="ej. Alergia nasal, vive congestionada o alergia a la Penicilina"
                  className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-lg focus:ring-1 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Enfermedades Crónicas</label>
                <input
                  type="text"
                  value={chronicIllnesses}
                  onChange={(e) => setChronicIllnesses(e.target.value)}
                  placeholder="ej. Hiperreactividad bronquial, asma"
                  className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-lg focus:ring-1 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Cirugías Previas</label>
                <input
                  type="text"
                  value={previousSurgeries}
                  onChange={(e) => setPreviousSurgeries(e.target.value)}
                  placeholder="ej. Apendicectomía a los 14 años"
                  className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-lg focus:ring-1 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Antecedentes Familiares</label>
                <input
                  type="text"
                  value={familyHistory}
                  onChange={(e) => setFamilyHistory(e.target.value)}
                  placeholder="ej. Madre con asma leve, Padre hipertenso"
                  className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-lg focus:ring-1 focus:ring-indigo-500"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-3 mt-4">
            <button
              type="button"
              onClick={() => setIsAdding(false)}
              className="px-4 py-2 border border-slate-200 text-slate-600 rounded-lg text-sm font-medium hover:bg-slate-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 shadow-sm flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" /> Registrar Paciente
            </button>
          </div>

          <div className="mt-4 flex items-center gap-1.5 text-slate-400 text-[11px] justify-center border-t border-slate-100 pt-3">
            <Shield className="w-3.5 h-3.5 text-teal-600" />
            <span>Los datos de identidad se sanitizan localmente antes de consultar con los modelos de IA.</span>
          </div>
        </form>
      )}
    </div>
  );
}
