/* Measure definitions, missing data notes, and historic CCG admission indicators */
(function (app) {
  "use strict";

  app.config = {
    Z_LIMIT: 1.96, // 95% overdispersion-adjusted funnel limits

    MEASURES: {
      prev: {
        key: "prev", label: "COPD prevalence", long: "Registered COPD prevalence",
        n: "regn", d: "list", dp: 2, flag: false,
        what: "Share of patients on the GP list who are on the COPD register.",
        num: "Patients on the COPD register", den: "All registered patients (list size)",
        year: "2021/22", src: "QOF 2021/22 (course Full_Data)",
        read: "Higher prevalence means more diagnosed COPD in the population. It reflects need and case-finding, not service quality."
      },
      c8: {
        key: "c8", label: "Rehab referral", long: "Pulmonary rehabilitation referral recorded (COPD008)",
        n: "c8n", d: "c8d", dp: 1, flag: true,
        what: "Share of eligible COPD patients with a referral to pulmonary rehabilitation recorded.",
        num: "Patients meeting COPD008", den: "COPD008 eligible patients, including those with a personalised care adjustment (PCA)",
        year: "2021/22", src: "QOF 2021/22 (course Full_Data)",
        read: "Counts a recorded referral offer, not completed rehabilitation. Low values can come from eligibility, case mix or recording."
      },
      c10: {
        key: "c10", label: "Annual review", long: "Annual COPD review recorded (COPD010)",
        n: "c10n", d: "c10d", dp: 1, flag: true,
        what: "Share of COPD patients with a review in the last 12 months.",
        num: "Patients meeting COPD010", den: "COPD010 eligible patients, including PCA",
        year: "2021/22", src: "QOF 2021/22 (course Full_Data)",
        read: "A recording measure. Review content and quality are not captured."
      },
      pca: {
        key: "pca", label: "Exceptions (PCA)", long: "Personalised care adjustment rate, all COPD indicators",
        n: "pcan", d: "pcad", dp: 1, flag: true, highOnly: true,
        what: "Share of indicator places removed through personalised care adjustments.",
        num: "PCAs across COPD indicators", den: "Indicator denominators plus PCAs",
        year: "2021/22", src: "QOF 2021/22 (course Full_Data)",
        read: "A high rate is a prompt to check how exceptions are recorded. It is not a measure of poor care."
      }
    },

    MISSING: {
      vacc: { label: "Vaccination", text: "Requested in the interview. Which vaccines and which patients are still to be agreed, and no data has been supplied." },
      smoke: { label: "Smoking status", text: "Requested in the interview. Smoking status for COPD patients is not in the current data supply." }
    },

    ADMISSIONS: {
      copd_adm: {
        label: "COPD admissions", long: "Emergency hospital admissions for COPD, all ages",
        unit: "per 100,000", year: "2020/21", dp: 1,
        note: "Age-standardised rate per 100,000 as labelled in the source extract."
      },
      ast_adult_adm: {
        label: "Asthma admissions, 19+", long: "Emergency hospital admissions for asthma, aged 19 and over",
        unit: "per 100,000", year: "2020/21", dp: 1,
        note: "Rate per 100,000. Check the standardisation method in OHID Fingertips before comparing with other sources."
      },
      ast_u19_adm: {
        label: "Asthma admissions, under 19", long: "Hospital admissions for asthma, under 19",
        unit: "per 100,000", year: "2020/21", dp: 1,
        note: "Rate per 100,000. Small numbers in some areas."
      },
      ast_prev: {
        label: "Asthma prevalence, 6+", long: "Registered asthma prevalence, aged 6 and over",
        unit: "%", year: "2021/22", dp: 2,
        note: "Share of patients aged 6 and over on the asthma register."
      }
    }
  };
})(window.ManagerApp = window.ManagerApp || {});
