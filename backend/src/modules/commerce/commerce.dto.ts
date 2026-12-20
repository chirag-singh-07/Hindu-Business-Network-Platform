import { IsBoolean, IsIn, IsInt, IsString, Matches, Max, MaxLength, Min, MinLength } from 'class-validator';
export class CommerceSettingsDto {
  @IsInt() @Min(0) revision!: number;
  @IsInt() @Min(100) @Max(10000000) monthlyAmountMinor!: number;
  @IsInt() @Min(0) @Max(90) annualDiscountPercent!: number;
  @IsInt() @Min(0) @Max(50) taxPercent!: number;
  @IsInt() @Min(0) @Max(180) refundDays!: number;
  @IsString() @Matches(/^$|^[1-9][0-9]{7,14}$/) whatsappNumber!: string;
  @IsBoolean() checkoutEnabled!: boolean;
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
