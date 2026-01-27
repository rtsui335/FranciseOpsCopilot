# FranciseOpsCopilot
Franchise Operations Copilot or Franchise Ops Copilot for short is a productivity AI platform that I built as a solo project to modernize franchise operations by replacing fragmented dashboards and manual workflows with a single system that scores performance, flags risks, and recommends actions automatically. Franchise brands generate huge amounts of operational data every day, but turning that data into decisions often requires manual analysis across multiple tools. This project aims to solve that problem by building an end-to-end workflow: data ingestion -> normalization -> KPI computation -> health scoring -> AI-generated action plans.

The app ingests daily store metrics such as revenue, transaction volume, refunds, labor hours/costs, and unstructured signals like customer reviews. It computes key KPIs (labor %, refund rate, week-over-week sales changes, sentiment themes) and detects anomalies. From there, an LLM generates structured, ranked recommendations that include the issue, the supporting evidence, and practical next steps an operator can take immediately. The project is designed to mimic real operational environments where teams need clarity, prioritization, and explainability — not just raw charts. I also wanted to learn a new model of using TypeScript, React and JS to build something that I can incorperate AI into and play around with databases. I'm excited for you to see the work that I have put into this!

Built With:

Frontend: TypeScript, React, Next.js

Backend: REST APIs, Node.js, Postgres (relational schema + analytics tables)

AI Layer: LLM prompting + structured JSON outputs for action items

Data Layer: ETL-style ingestion + cleaning using Python (optional Airflow later)

Future Add-ons: Airflow scheduling, time-series databases, RAG for company playbooks
