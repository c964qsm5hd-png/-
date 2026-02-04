
import { GoogleGenAI, Type } from "@google/genai";
import { Employee, Project, WorkLog } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const getWorkSummary = async (
  logs: WorkLog[],
  employees: Employee[],
  projects: Project[]
) => {
  const dataString = JSON.stringify({ logs, employees, projects });
  
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: `נתח את נתוני העבודה הבאים וספק סיכום מנהלים קצר בעברית הכולל:
    1. סה"כ עלויות שכר.
    2. הפרויקט הרווחי ביותר/הפעיל ביותר.
    3. המלצות לייעול (למשל אם יש הרבה שעות נוספות).
    
    נתונים: ${dataString}`,
    config: {
      temperature: 0.7,
    }
  });

  return response.text;
};
