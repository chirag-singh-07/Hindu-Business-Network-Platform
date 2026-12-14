const examples: Record<string, string> = {
  firstName: "First name",
  lastName: "Last name",
  fullName: "Your full name",
  displayName: "Name shown to other members",
  headline: "Founder at a textile studio",
  bio: "Introduce yourself and your work",
  businessName: "Sunrise Textiles",
  industry: "Textiles and apparel",
  category: "Handwoven fabrics",
  description: "Describe what you offer and who you serve",
  addressLine1: "Building, street and locality",
  city: "Mumbai",
  state: "Maharashtra",
  countryCode: "IN",
  postalCode: "400001",
  contactPhone: "+919876543210",
  contactEmail: "hello@example.com",
  email: "name@example.com",
  phone: "+919876543210",
  rating: "1 to 5",
  reason: "Describe what happened",
  title: "Your ad headline",
  copy: "Describe your offer",
  url: "https://example.com/offer",
  currentPassword: "Enter your current password",
  newPassword: "12 to 128 characters",
  confirm: "Repeat your new password",
  confirmNewPassword: "Repeat your new password",
  code: "000000",
  q: "Search by display name",
}
export function example(name: string, label = "") {
  if (name === "text")
    return label === "Message"
      ? "Write a message"
      : "Share your experience with this member"
  if (name === "content")
    return label.toLowerCase().includes("comment")
      ? "Write a comment"
      : "Write your update"
  return examples[name] ?? label
}
export function clean(name: string, value: string) {
  if (/password|^confirm$/i.test(name)) return value
  const text = value.trim()
  if (name === "countryCode") return text.toUpperCase()
  if (name === "contactPhone" || name === "phone")
    return text.replace(/[\s()-]/g, "")
  return text
}
export function fieldMessage(
  name: string,
  raw: string,
  options: {
    required?: boolean
    min?: number
    max?: number
    country?: string
    password?: string
    signup?: boolean
  } = {}
) {
  const v = clean(name, raw)
  if (name === "termsAccepted")
    return v ? "" : "Accept the terms and privacy notice to continue."
  if (!v.trim())
    return options.required || raw.length ? "Enter a value to continue." : ""
  if (options.min && Array.from(v).length < options.min)
    return "Enter at least " + options.min + " characters."
  if (options.max && v.length > options.max)
    return "Use at most " + options.max + " characters."
  switch (name) {
    case "email":
    case "contactEmail": {
      const [local] = v.split("@")
      if (
        !/^[^\s@<>]+@(?:[\p{L}\d](?:[\p{L}\d-]*[\p{L}\d])?\.)+[\p{L}]{2,}$/u.test(
          v
        ) ||
        local.length > 64 ||
        local.startsWith(".") ||
        local.endsWith(".") ||
        local.includes("..")
      )
        return "Enter a valid email such as name@example.com."
      break
    }
    case "phone":
    case "contactPhone":
      if (!/^\+?[1-9]\d{7,14}$/.test(v))
        return "Include the country calling code and 8 to 15 digits, for example +919876543210."
      break
    case "countryCode":
      if (!/^[A-Z]{2}$/.test(v)) return "Use two letters, for example IN or US."
      break
    case "postalCode":
      if (
        options.country?.trim().toUpperCase() === "IN" &&
        !/^[1-9]\d{5}$/.test(v)
      )
        return "Enter a six-digit Indian PIN code, for example 400001."
      if (!/^[\p{L}\d][\p{L}\p{M}\d -]*$/u.test(v))
        return "Use letters, digits, spaces or hyphens."
      break
    case "firstName":
    case "lastName":
    case "fullName":
    case "city":
    case "state":
    case "industry":
      if (!/\p{L}/u.test(v)) return "Include at least one letter."
      break
    case "displayName":
    case "addressLine1":
    case "businessName":
    case "category":
      if (!/[\p{L}\p{N}]/u.test(v)) return "Include a letter or number."
      break
    case "code":
      if (!/^\d{6}$/.test(v)) return "Enter the six digits from your email."
      break
    case "confirm":
    case "confirmNewPassword":
      if (raw !== options.password) return "Passwords do not match."
      break
    case "password":
      if (
        options.signup &&
        !(
          /[a-z]/.test(raw) &&
          /[A-Z]/.test(raw) &&
          /\d/.test(raw) &&
          /[^A-Za-z0-9]/.test(raw)
        )
      )
        return "Include uppercase and lowercase letters, a number and a symbol."
      break
    case "url": {
      const error = "Use a complete HTTPS link without a username or password."
      try {
        const url = new URL(v)
        if (
          !/^https:\/\/[^\s\\]+$/i.test(v) ||
          url.username ||
          url.password ||
          (!url.hostname.includes(".") && !url.hostname.startsWith("["))
        )
          return error
      } catch {
        return error
      }
      break
    }
    case "rating":
      if (!/^[1-5]$/.test(v)) return "Choose a whole number from 1 to 5."
  }
  return ""
}
export function imageMessage(file?: Pick<File, "size" | "type">) {
  return file &&
    (!file.size ||
      file.size > 5 * 1024 * 1024 ||
      !["image/jpeg", "image/png", "image/webp"].includes(file.type))
    ? "Choose a nonempty JPEG, PNG or WebP file up to 5 MB."
    : ""
}
