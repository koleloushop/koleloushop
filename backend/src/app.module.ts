import { Module } from '@nestjs/common';
import { APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { ScheduleModule } from '@nestjs/schedule';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { env } from './config/env';
import { JobsModule } from './jobs/jobs.module';
import { AccountModule } from './modules/account/account.module';
import { AdminModule } from './modules/admin/admin.module';
import { AiModule } from './modules/ai/ai.module';
import { AuthGuard } from './modules/auth/auth.guard';
import { AuthModule } from './modules/auth/auth.module';
import { CartModule } from './modules/cart/cart.module';
import { CatalogModule } from './modules/catalog/catalog.module';
import { CheckoutModule } from './modules/checkout/checkout.module';
import { ContentModule } from './modules/content/content.module';
import { AuditInterceptor } from './modules/core/audit.service';
import { CoreModule } from './modules/core/core.module';
import { HealthModule } from './modules/health/health.module';
import { InventoryModule } from './modules/inventory/inventory.module';
import { MarketingModule } from './modules/marketing/marketing.module';
import { MediaModule } from './modules/media/media.module';
import { MessagingModule } from './modules/messaging/messaging.module';
import { OrdersModule } from './modules/orders/orders.module';
import { PricingModule } from './modules/pricing/pricing.service';
import { ReturnsModule } from './modules/returns/returns.module';
import { ReviewsModule } from './modules/reviews/reviews.module';
import { QuestionsModule } from './modules/reviews/questions.module';
import { SeoModule } from './modules/seo/seo.module';
import { ShippingModule } from './modules/shipping/shipping.module';
import { TeamModule } from './modules/team/team.module';
import { PrismaModule } from './prisma/prisma.service';

@Module({
  imports: [
    PrismaModule, CoreModule,
    ThrottlerModule.forRootAsync({ useFactory: () => ({ throttlers: [{ ttl: 60_000, limit: env().NODE_ENV === 'test' ? 10_000 : 240 }] }) }),
    ScheduleModule.forRoot(),
    AuthModule, AccountModule, TeamModule,
    CatalogModule, PricingModule, MediaModule, InventoryModule, ShippingModule,
    CartModule, OrdersModule, CheckoutModule, ReturnsModule,
    MarketingModule, MessagingModule, ContentModule, ReviewsModule, QuestionsModule,
    AdminModule, AiModule, SeoModule, HealthModule, JobsModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: AuthGuard },
    { provide: APP_INTERCEPTOR, useClass: AuditInterceptor },
  ],
})
export class AppModule {}
