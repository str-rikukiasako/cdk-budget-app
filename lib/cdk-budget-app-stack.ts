import * as cdk from 'aws-cdk-lib';
import * as budgets from 'aws-cdk-lib/aws-budgets';
import { Construct } from 'constructs';

export class CdkBudgetAppStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    // 毎月10ドルの予算を設定
    new budgets.CfnBudget(this, 'MyMonthlyBudget', {
      budget: {
        budgetName: 'Monthly_Main_Budget',
        budgetType: 'COST',
        timeUnit: 'MONTHLY',
        budgetLimit: {
          amount: 10, // 10ドル
          unit: 'USD',
        },
      },
      // オプション：ここに通知設定（SNSやメール）を追加することもできます
    });
  }
}