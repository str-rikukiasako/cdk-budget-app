import * as cdk from 'aws-cdk-lib';
import { Construct } from 'constructs';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as iam from 'aws-cdk-lib/aws-iam';
import * as targets from 'aws-cdk-lib/aws-events-targets';
import * as scheduler from 'aws-cdk-lib/aws-scheduler'; // 高機能なSchedulerを使用

export class AwsCostNotifierStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    // 1. Lambda用のIAMロールと権限ポリシーの定義
    const lambdaRole = new iam.Role(this, 'CostNotifierLambdaRole', {
      assumedBy: new iam.ServicePrincipal('lambda.amazonaws.com'),
      managedPolicies: [
        iam.ManagedPolicy.fromAwsManagedPolicyName('service-role/AWSLambdaBasicExecutionRole'),
      ],
    });

    // Cost Explorerへのアクセス権限（リソース制限ができないため "*" になります）
    lambdaRole.addToPolicy(new iam.PolicyStatement({
      actions: ['ce:GetCostAndUsage'],
      resources: ['*'],
    }));

    // Amazon SESへの送信権限（特定の送信元ARNに絞るのがベストプラクティス）
    lambdaRole.addToPolicy(new iam.PolicyStatement({
      actions: ['ses:SendEmail', 'ses:SendRawEmail'],
      resources: [`arn:aws:ses:${this.region}:${this.account}:identity/*`],
    }));

    // 2. Lambda関数の定義
    const costNotifierLambda = new lambda.Function(this, 'CostNotifierLambda', {
      runtime: lambda.Runtime.NODEJS_20_X,
      handler: 'index.handler',
      code: lambda.Code.fromAsset('lambda'), // 'lambda'フォルダ内にプログラムを配置
      role: lambdaRole,
      timeout: cdk.Duration.seconds(30), // API通信があるため少し長めに設定
      environment: {
        FROM_ADDRESS: 'rikukiasako@satori.co.jp',
        TO_ADDRESS: 'rikukiasako@satori.co.jp',
      },
    });

    // 3. EventBridge Schedulerによる定時実行設定 (日本時間 毎週水曜 AM 9:00)
    // 従来のRuleより、タイムゾーン指定ができる「Scheduler」が現在は推奨されます
    const schedulerRole = new iam.Role(this, 'SchedulerRole', {
      assumedBy: new iam.ServicePrincipal('scheduler.amazonaws.com'),
    });
    costNotifierLambda.grantInvoke(schedulerRole);

    new scheduler.CfnSchedule(this, 'WeeklyCostSchedule', {
      flexibleTimeWindow: { mode: 'OFF' },
      scheduleExpression: 'cron(0 9 ? * WED *)', // 毎週水曜 9:00
      scheduleExpressionTimezone: 'Asia/Tokyo',  // タイムゾーンを東京に指定可能
      target: {
        arn: costNotifierLambda.functionArn,
        roleArn: schedulerRole.roleArn,
      },
    });
  }
}