import { IsBoolean, IsIn, IsInt, IsOptional, IsString, Matches, Max, MaxLength, Min, MinLength } from 'class-validator';
export class CommerceSettingsDto {
  @IsInt() @Min(0) revision!: number;
  @IsInt() @Min(100) @Max(10000000) monthlyAmountMinor!: number;
  @IsInt() @Min(0) @Max(90) annualDiscountPercent!: number;
  @IsInt() @Min(0) @Max(50) taxPercent!: number;
  @IsInt() @Min(0) @Max(180) refundDays!: number;
  @IsString() @Matches(/^$|^[1-9][0-9]{7,14}$/) whatsappNumber!: string;
  @IsBoolean() checkoutEnabled!: boolean;
  @IsOptional() @IsString() @MaxLength(120) supplierLegalName?: string;
  @IsOptional() @IsString() @MaxLength(300) supplierAddress?: string;
  @IsOptional() @IsString() @Matches(/^$|^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/) supplierGstin?: string;
  @IsOptional() @IsString() @Matches(/^$|^[0-9]{4,8}$/) supplierSac?: string;
}
export class CheckoutDto {
  @IsIn(['monthly', 'annual']) interval!: 'monthly' | 'annual';
  @IsString() @Matches(/^[a-zA-Z0-9_-]{16,80}$/) requestKey!: string;
  @IsInt() @Min(0) settingsRevision!: number;
}
export class ConfirmPaymentDto {
  @IsString() @Matches(/^pay_[A-Za-z0-9]+$/) paymentId!: string;
  @IsString() @Matches(/^[a-fA-F0-9]{64}$/) signature!: string;
}
export class RefundDto {
  @IsString() @MinLength(5) @MaxLength(500) reason!: string;
}
