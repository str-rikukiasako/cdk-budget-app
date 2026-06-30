import * as cdk from 'aws-cdk-lib';
import * as budgets from 'aws-cdk-lib/aws-budgets';
import { Construct } from 'constructs';

export class CdkBudgetAppStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);
    

    const emailaddress = 'rikukiasako@satori.co.jp'; // メアド指定

    // 予算を設定
    new budgets.CfnBudget(this, 'MyMonthlyBudget', {
      budget: {
        budgetName: 'Monthly_Main_Budget',
        budgetType: 'COST',
        timeUnit: 'WEEKLY',
        budgetLimit: {
          amount: 1000, // 1000ドル
          unit: 'USD',
        },
      },
      // 通知設定
      notificationsWithSubscribers: [
        {
          notification: {
            comparisonOperator: 'GREATER_THAN',
            notificationType: 'ACTUAL',
            threshold: 80, // 予算の80%を超えた場合に通知
            thresholdType: 'PERCENTAGE',
          },
          subscribers: [
            {
              subscriptionType: 'EMAIL',
              address: emailaddress,
            },
          ],
        },
      ],
    });
  }
}