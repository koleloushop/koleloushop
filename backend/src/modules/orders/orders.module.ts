import { Global, Module } from '@nestjs/common';
import { LifecycleService } from './lifecycle.service';
import { AdminOrdersController, AdminShipmentsController, GuestOrdersController, MyOrdersController, MyTransactionsController, TrackingWebhookController } from './orders.controller';
import { OrdersService } from './orders.service';
import { PaymentsService } from './payments.service';
import { ShipmentsService } from './shipments.service';

@Global()
@Module({
  controllers: [MyOrdersController, MyTransactionsController, GuestOrdersController, AdminOrdersController, AdminShipmentsController, TrackingWebhookController],
  providers: [PaymentsService, LifecycleService, ShipmentsService, OrdersService],
  exports: [PaymentsService, LifecycleService, ShipmentsService, OrdersService],
})
export class OrdersModule {}
