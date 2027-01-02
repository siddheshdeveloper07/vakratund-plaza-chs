"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Building2, MapPin, Phone, UserCheck, X } from "lucide-react";
import { useAppState } from "@/components/providers/app-state-provider";
import { Badge, Button, Input, Label, Textarea } from "@/components/ui/primitives";

const DEFAULT_CITY = "";
const DEFAULT_STATE = "Maharashtra";

export function EditOwnerContactModal() {
  const { ownerContactTarget, closeOwnerContactModal, saveOwnerContact, lang } =
    useAppState();

  const [phone, setPhone] = useState("");
  const [alternatePhone, setAlternatePhone] = useState("");
  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [email, setEmail] = useState("");
  const [whatsappOptIn, setWhatsappOptIn] = useState(true);
  const [isResident, setIsResident] = useState(false);
  const [addressLine1, setAddressLine1] = useState("");
  const [addressLine2, setAddressLine2] = useState("");
  const [city, setCity] = useState(DEFAULT_CITY);
  const [stateName, setStateName] = useState(DEFAULT_STATE);
  const [pincode, setPincode] = useState("");
  const [notes, setNotes] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!ownerContactTarget) return;
    const c = ownerContactTarget.existingContact;
    setPhone(c?.phone || "");
    setAlternatePhone(c?.alternate_phone || "");
    setWhatsappNumber(c?.whatsapp_number || "");
    setEmail(c?.email || "");
    setWhatsappOptIn(c?.whatsapp_opt_in !== false);
    setIsResident(Boolean(c?.is_resident));
    setAddressLine1(c?.address_line1 || "");
    setAddressLine2(c?.address_line2 || "");
    setCity(c?.city || DEFAULT_CITY);
    setStateName(c?.state || DEFAULT_STATE);
    setPincode(c?.pincode || "");
    setNotes(c?.notes || "");
    setErrorMsg(null);
  }, [ownerContactTarget]);

  useEffect(() => {
    if (!ownerContactTarget) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [ownerContactTarget]);

  if (!ownerContactTarget) return null;

  const handleToggleResident = (checked: boolean) => {
    setIsResident(checked);
    if (checked && !addressLine1.trim()) {
      const unitText = ownerContactTarget.unit_labels_mr?.[0];
      setAddressLine1(
        unitText
          ? `${unitText}, वक्रतुंड प्लाझा सहकारी गृहनिर्माण संस्था`
          : "वक्रतुंड प्लाझा सहकारी गृहनिर्माण संस्था"
      );
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const trimmedEmail = email.trim();
    if (trimmedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setErrorMsg(
        lang === "mr" ? "कृपया वैध ईमेल पत्ता टाका" : "Please enter a valid email address"
      );
      return;
    }

    const trimmedPin = pincode.trim();
    if (trimmedPin && !/^\d{6}$/.test(trimmedPin)) {
      setErrorMsg(
        lang === "mr"
          ? "पिनकोड ६ अंकी असावा (उदा. 400001)"
          : "Pincode must be exactly 6 digits"
      );
      return;
    }

    setSubmitting(true);
    const saved = await saveOwnerContact({
      owner_id: ownerContactTarget.owner_id,
      full_name_norm: ownerContactTarget.full_name_norm,
      full_name_mr: ownerContactTarget.full_name_mr,
      unit_code_norm: ownerContactTarget.unit_code_norm ?? null,
      phone: phone.trim() || null,
      alternate_phone: alternatePhone.trim() || null,
      whatsapp_number: whatsappNumber.trim() || null,
      email: trimmedEmail || null,
      whatsapp_opt_in: whatsappOptIn,
      address_line1: addressLine1.trim() || null,
      address_line2: addressLine2.trim() || null,
      city: city.trim() || null,
      state: stateName.trim() || null,
      pincode: trimmedPin || null,
      is_resident: isResident,
      notes: notes.trim() || null,
    });
    setSubmitting(false);
    if (saved) closeOwnerContactModal();
  };

  return (
    <AnimatePresence>
      <div
        className="no-print fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-slate-950/45 p-0 sm:p-4 backdrop-blur-[2px]"
        onClick={closeOwnerContactModal}
      >
        <motion.div
          initial={{ opacity: 0, y: 24, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 24, scale: 0.98 }}
          transition={{ duration: 0.18 }}
          onClick={(e) => e.stopPropagation()}
          className="flex max-h-[92dvh] w-full max-w-xl flex-col rounded-t-2xl sm:rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] shadow-[var(--shadow-elevated)] overflow-hidden"
        >
          {/* Mobile sheet grab handle */}
          <div className="sm:hidden flex justify-center pt-2 pb-1 shrink-0">
            <span className="h-1 w-10 rounded-full bg-[var(--border-strong)]" />
          </div>

          <div className="flex items-start justify-between gap-2.5 border-b border-[var(--border-subtle)] px-4 sm:px-5 py-3.5 sm:py-4 shrink-0">
            <div className="flex items-start gap-2.5 min-w-0">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--brand-accent-soft)] text-[var(--brand-primary)]">
                <UserCheck className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <h3 className="text-base font-bold text-[var(--text-primary)] truncate">
                  {lang === "mr"
                    ? "मालकाचा संपर्क व पत्ता"
                    : "Owner Contact & Address"}
                </h3>
                <p className="text-xs font-medium text-[var(--text-secondary)] truncate">
                  {ownerContactTarget.full_name_mr}
                </p>
                {ownerContactTarget.unit_labels_mr &&
                  ownerContactTarget.unit_labels_mr.length > 0 && (
                    <div className="mt-1 flex flex-wrap gap-1">
                      {ownerContactTarget.unit_labels_mr.map((lbl) => (
                        <Badge key={lbl} tone="neutral" className="text-[10px] py-0 px-1.5">
                          {lbl}
                        </Badge>
                      ))}
                    </div>
                  )}
              </div>
            </div>
            <button
              onClick={closeOwnerContactModal}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] cursor-pointer"
              aria-label="Close modal"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-1 flex-col min-h-0">
            <div className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-5 space-y-4">
              {errorMsg && (
                <div className="rounded-xl border border-[var(--status-overdue-border)] bg-[var(--status-overdue-bg)] px-3 py-2 text-xs font-medium text-[var(--status-overdue)]">
                  {errorMsg}
                </div>
              )}

              {/* Contact section */}
              <div className="space-y-3">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)]">
                  <Phone className="h-3.5 w-3.5 text-[var(--brand-primary)]" />
                  <span>{lang === "mr" ? "संपर्क तपशील" : "Contact Numbers & Email"}</span>
                </div>

                <div className="grid grid-cols-1 min-[420px]:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="owner-phone">
                      {lang === "mr" ? "मुख्य मोबाईल नं." : "Primary Mobile"}
                    </Label>
                    <Input
                      id="owner-phone"
                      type="tel"
                      inputMode="tel"
                      placeholder="98XXXXXXXX"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="num-tabular"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="owner-alt-phone">
                      {lang === "mr" ? "पर्यायी फोन" : "Alternate Phone"}
                    </Label>
                    <Input
                      id="owner-alt-phone"
                      type="tel"
                      inputMode="tel"
                      placeholder={lang === "mr" ? "ऐच्छिक" : "Optional"}
                      value={alternatePhone}
                      onChange={(e) => setAlternatePhone(e.target.value)}
                      className="num-tabular"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 min-[420px]:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="owner-whatsapp">
                      {lang === "mr" ? "WhatsApp नं." : "WhatsApp Number"}
                    </Label>
                    <Input
                      id="owner-whatsapp"
                      type="tel"
                      inputMode="tel"
                      placeholder={
                        lang === "mr" ? "मुख्य नं. समान असल्यास रिकामे सोडा" : "Same as mobile if blank"
                      }
                      value={whatsappNumber}
                      onChange={(e) => setWhatsappNumber(e.target.value)}
                      className="num-tabular"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="owner-email">
                      {lang === "mr" ? "ईमेल पत्ता" : "Email Address"}
                    </Label>
                    <Input
                      id="owner-email"
                      type="email"
                      placeholder="name@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </div>
                </div>

                <label className="flex items-center gap-2 text-xs text-[var(--text-secondary)] cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={whatsappOptIn}
                    onChange={(e) => setWhatsappOptIn(e.target.checked)}
                    className="h-4 w-4 rounded border-[var(--border-strong)] accent-[var(--brand-primary)]"
                  />
                  <span>
                    {lang === "mr"
                      ? "WhatsApp स्मरणपत्रांसाठी संमती"
                      : "Opt-in for WhatsApp maintenance reminders"}
                  </span>
                </label>
              </div>

              {/* Address section */}
              <div className="space-y-3 border-t border-[var(--border-subtle)] pt-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)]">
                    <MapPin className="h-3.5 w-3.5 text-[var(--brand-primary)]" />
                    <span>{lang === "mr" ? "पत्रव्यवहाराचा पत्ता" : "Correspondence Address"}</span>
                  </div>
                  <label className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--brand-primary)] cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={isResident}
                      onChange={(e) => handleToggleResident(e.target.checked)}
                      className="h-3.5 w-3.5 rounded border-[var(--border-strong)] accent-[var(--brand-primary)]"
                    />
                    <Building2 className="h-3.5 w-3.5" />
                    <span>
                      {lang === "mr" ? "वक्रतुंड प्लाझामध्येच राहतात" : "Lives in Vakratund Plaza"}
                    </span>
                  </label>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="owner-addr1">
                    {lang === "mr" ? "पत्ता ओळ १ (घर / इमारत / रस्ता)" : "Address Line 1 (House / Bldg / Street)"}
                  </Label>
                  <Input
                    id="owner-addr1"
                    placeholder={lang === "mr" ? "उदा. फ्लॅट २०२, वक्रतुंड प्लाझा" : "e.g., Flat 202, Vakratund Plaza"}
                    value={addressLine1}
                    onChange={(e) => setAddressLine1(e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="owner-addr2">
                    {lang === "mr" ? "पत्ता ओळ २ (परिसर / खूण)" : "Address Line 2 (Area / Landmark)"}
                  </Label>
                  <Input
                    id="owner-addr2"
                    placeholder={lang === "mr" ? "ऐच्छिक" : "Optional"}
                    value={addressLine2}
                    onChange={(e) => setAddressLine2(e.target.value)}
                  />
                </div>

                <div className="grid grid-cols-1 min-[420px]:grid-cols-3 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="owner-city">{lang === "mr" ? "शहर / गाव" : "City / Town"}</Label>
                    <Input
                      id="owner-city"
                      placeholder={lang === "mr" ? "शहर" : "City"}
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="owner-state">{lang === "mr" ? "राज्य" : "State"}</Label>
                    <Input
                      id="owner-state"
                      placeholder="Maharashtra"
                      value={stateName}
                      onChange={(e) => setStateName(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="owner-pin">{lang === "mr" ? "पिनकोड" : "Pincode"}</Label>
                    <Input
                      id="owner-pin"
                      inputMode="numeric"
                      maxLength={6}
                      placeholder="400001"
                      value={pincode}
                      onChange={(e) => setPincode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                      className="num-tabular font-mono"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-1.5 border-t border-[var(--border-subtle)] pt-4">
                <Label htmlFor="owner-notes">{lang === "mr" ? "नोंद / टिपणी" : "Notes"}</Label>
                <Textarea
                  id="owner-notes"
                  placeholder={
                    lang === "mr"
                      ? "उदा. भाडेकरूची माहिती किंवा संपर्क वेळ"
                      : "e.g., preferred call time, correspondence note"
                  }
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>
            </div>

            <div className="shrink-0 grid grid-cols-2 sm:flex sm:justify-end gap-2 border-t border-[var(--border-subtle)] bg-[var(--bg-card)] px-4 sm:px-5 pt-3 pb-safe sm:py-3.5">
              <Button
                type="button"
                variant="secondary"
                size="lg"
                className="sm:h-9 sm:px-3.5 sm:text-sm"
                onClick={closeOwnerContactModal}
              >
                {lang === "mr" ? "रद्द करा" : "Cancel"}
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="lg"
                className="sm:h-9 sm:px-3.5 sm:text-sm"
                disabled={submitting}
              >
                {submitting
                  ? lang === "mr"
                    ? "जतन होत आहे..."
                    : "Saving..."
                  : lang === "mr"
                  ? "तपशील जतन करा"
                  : "Save Contact"}
              </Button>
            </div>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
