/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface VitalSigns {
  weight: string; // in kg
  height: string; // in cm
  temperature: string; // in °C
  heartRate: string; // bpm
  respRate: string; // rpm
  bloodPressure: string; // mmHg
  imc?: string; // IMC automatically calculated
}

export interface PerinatalHistory {
  birthWeight: string; // kg
  gestationalWeeks: string; // weeks
  deliveryType: 'Vaginal' | 'Cesárea' | '';
  complications: string;
}

export interface PersonalHistory {
  allergies: string;
  chronicIllnesses: string;
  previousSurgeries: string;
  familyHistory: string;
}

export interface SkinLesionLog {
  id: string;
  date: string;
  imageUrl: string;
  analysis: string;
}

export interface ClinicalRecord {
  id: string;
  patientId: string;
  date: string;
  reason: string; // Motivo de Consulta
  currentIllness: string; // Enfermedad Actual
  vitalSigns: VitalSigns;
  physicalExam: string; // Hallazgos del examen físico
  studiesPerformed: string; // Estudios previos o realizados
  prescriptions: string; // Tratamiento y dosis estructurada
  diagnosis: string; // Diagnóstico presuntivo o final
  whatsappDraft?: string; // Borrador para enviar por WhatsApp
  skinLesions?: SkinLesionLog[];
}

export interface Patient {
  id: string;
  name: string;
  lastName: string;
  dni: string;
  sex: 'M' | 'F' | '';
  birthDate: string;
  phone: string; // Parent phone (e.g. Mother/Father)
  parentName: string;
  perinatal: PerinatalHistory;
  personal: PersonalHistory;
  records: ClinicalRecord[];
}

export interface AICopilotResponse {
  differentials: Array<{
    name: string;
    probability: 'Alta' | 'Media' | 'Baja';
    reason: string;
  }>;
  suggestedQuestions: string[];
  physicalExamGuide: string[];
  alerts: {
    milestones: string[];
    vaccines: string[];
    tips: string[];
  };
}

export interface OCRValue {
  name: string;
  value: string;
  unit: string;
  status: 'normal' | 'high' | 'low';
  referenceRange: string;
}

export interface OCRAIResult {
  values: OCRValue[];
  summary: string;
}
