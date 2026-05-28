/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface PostCopy {
  hook: string;
  body: string;
  cta: string;
  hashtags: string;
}

export interface DermasteticPost {
  id: string;
  treatment: string;
  angle: string;
  target: string;
  tone: string;
  imagePrompt: string;
  imageUrl?: string; // Stored as base64 or placeholder URL
  copy: PostCopy;
  createdAt: string;
  scheduledDate?: string; // Keep track of content calendar scheduling
}

export interface BrandGuideline {
  key: string;
  title: string;
  content: string;
  example: string;
}
