// Prints company -> host for researched companies with no domain whose founder source is their own site.
import fs from "node:fs";
const MEDIA = /(inc42|entrackr|yourstory|indianstartupnews|startupfeed|entrepreneur|economictimes|indiatimes|thehindubusinessline|livemint|moneycontrol|prnewswire|businesswire|ptinews|tracxn|linkedin|crunchbase|dealroom|seedtable|startupoint|ycombinator|elevationcapital|antler|lokcapital|pentathlon|dsgcp|specialeinvest|blume|z47|siliconindia|cnbctv18|expresspharma|newsvoir|fnbnews|peepalsglobal|justraisedfunding|bharatfast|indiaai|medianews4u|etvbharat|bloomberg|techcrunch|bvp|dealroom|google|accel|peakxv|titancapital|ajuniorvc|southparkcommons)/;
const s = JSON.parse(fs.readFileSync("data/startups.json", "utf8")).companies;
const out = {};
for (const c of s.filter((c) => c.researchStatus === "researched" && !c.domain)) {
  const urls = [...c.people.flatMap((p) => p.sources), ...c.sources];
  const own = urls.map((u) => new URL(u).hostname.replace(/^www\./, "")).find((h) => !MEDIA.test(h));
  if (own) out[c.id] = own;
}
console.log(JSON.stringify(out));
