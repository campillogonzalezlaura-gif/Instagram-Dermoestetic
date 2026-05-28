/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BrandGuideline } from "./types";

export const brandGuidelines: BrandGuideline[] = [
  {
    key: "rigor",
    title: "🔬 Rigor Científico y Médico",
    content: "Evita reclamos exagerados de 'borrado inmediato de arrugas' o 'soluciones mágicas'. Explica el proceso a nivel celular o anatómico de forma comprensible (ej. estimular los fibroblastos, relajar la musculatura dinámica, reponer soporte graso perdido).",
    example: "Incorrecto: '¡Elimina tus arrugas en 5 minutos con Bótox!'\nCorrecto: 'La toxina botulínica relaja la contracción de los pequeños músculos faciales que provocan las arrugas dinámicas, devolviendo una mirada descansada sin alterar tus expresiones nativas.'"
  },
  {
    key: "elegance",
    title: "✨ Estilo Editorial de Lujo",
    content: "Dermastetic es clínica boutique. Inspirado en editoriales de moda y dermatología premium. En el prompt de imagen, prioriza primeros planos artísticos, luces indirectas suaves de estudio, texturas de piel frescas y sanas, y frascos traslúcidos elegantes sobre clichés de jeringuillas o dolor.",
    example: "Evita: 'Jeringuilla con aguja apuntando al rostro.'\nPropón: 'Primer plano de frasco minimalista de cristal ámbar sobre mármol crema, bañado por una luz natural cálida y suave.'"
  },
  {
    key: "empathy",
    title: "🤝 Empatía y Confianza Clínica",
    content: "El tono debe ser comprensivo, reconociendo las preocupaciones reales del paciente (pérdida de elasticidad, acné tardío, expresión cansada) sin juzgar ni generar complejos. El objetivo es empoderar la belleza nativa de cada paciente.",
    example: "Incorrecto: '¿Tienes cara de cansada?'\nCorrecto: 'Con el paso del tiempo, el rostro pierde soporte de manera natural. Ayudamos a restaurar la estructura y frescura original de de tu piel.'"
  }
];

export const preSetTreatments = [
  {
    title: "Toxina Botulínica (Bótox)",
    category: "Neuromoduladores",
    description: "Relajación selectiva de arrugas de expresión en frente, entrecejo y patas de gallo.",
    icon: "Sparkles"
  },
  {
    title: "Relleno con Ácido Hialurónico",
    category: "Voluminización",
    description: "Reposicionamiento de volúmenes faciales perdidos e hidratación profunda de labios o pómulos.",
    icon: "GlassWater"
  },
  {
    title: "Protocolo para Manchas / Melasma",
    category: "Luminosidad",
    description: "Peeling químico médico + láser de picosegundos para unificar el tono de la piel.",
    icon: "SunDim"
  },
  {
    title: "Láser CO2 Fraccionado",
    category: "Renovación Cutánea",
    description: "Rejuvenecimiento profundo de la piel, marcas de acné y cicatrices mediante ablación controlada.",
    icon: "Zap"
  },
  {
    title: "Bioestimulador de Colágeno",
    category: "Flacidez",
    description: "Tratamientos inductores (Radiesse / Sculptra) para redefinir el óvalo facial de forma progresiva.",
    icon: "Activity"
  }
];
