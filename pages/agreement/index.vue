<template>
	<view class="agreement">
		<!-- <view class="header">
			<text class="title">{{ pageTitle }}</text>
		</view> -->
		<scroll-view class="content" scroll-y>
			<view class="content-inner">
				<text class="text">{{ content }}</text>
			</view>
		</scroll-view>
	</view>
</template>

<script setup>
	import {
		ref
	} from 'vue'
	import {
		onLoad
	} from '@dcloudio/uni-app' 

	const pageTitle = ref('用户协议')
	const content = ref('')

	onLoad((options) => {
		const type = options.type || 'user'

		if (type === 'user') {
			pageTitle.value = '用户协议'
			content.value = userAgreement
		} else if (type === 'privacy') {
			pageTitle.value = '隐私政策'
			content.value = privacyPolicy
		}
	})

	const userAgreement = `用户协议

欢迎使用宠物资讯小程序！

一、服务条款的接受
本应用根据以下服务条款为您提供服务。这些条款可由本应用随时更新，且毋须另行通知。

二、服务内容
1. 本应用的具体内容由本应用根据实际情况提供。
2. 本应用仅提供相关的网络服务，除此之外与相关网络服务有关的设备（如个人电脑、手机、及其他与接入互联网或移动网有关的装置）及所需的费用（如为接入互联网而支付的电话费及上网费）均应由用户自行负担。

三、用户行为规范
1. 用户不得利用本应用制作、复制、发布、传播如下内容：
   (1) 反对宪法所确定的基本原则的；
   (2) 危害国家安全，泄露国家秘密，颠覆国家政权，破坏国家统一的；
   (3) 损害国家荣誉和利益的；
   (4) 煽动民族仇恨、民族歧视，破坏民族团结的；
   (5) 破坏国家宗教政策，宣扬邪教和封建迷信的；
   (6) 散布谣言，扰乱社会秩序，破坏社会稳定的；
   (7) 散布淫秽、色情、赌博、暴力、凶杀、恐怖或者教唆犯罪的；
   (8) 侮辱或者诽谤他人，侵害他人合法权益的；
   (9) 含有法律、行政法规禁止的其他内容的。

四、隐私保护
保护用户隐私是本应用的一项基本政策，本应用保证不对外公开或向第三方提供用户的注册资料及用户在使用网络服务时存储在本应用的非公开内容。

五、免责声明
1. 用户明确同意其使用本应用服务所存在的风险将完全由其自己承担。
2. 本应用不担保服务一定能满足用户的要求，也不担保服务不会受中断。

六、其他
本协议构成双方对本协议之约定事项及其他有关事宜的完整协议，除本协议规定的之外，未赋予本协议各方其他权利。`

	const privacyPolicy = `隐私政策

欢迎使用宠物资讯小程序！

本应用尊重并保护所有使用服务用户的个人隐私权。为了给您提供更准确、更有个性化的服务，本应用会按照本隐私权政策的规定使用和披露您的个人信息。

一、适用范围
1. 在您注册本应用帐号时，您根据本应用要求提供的个人注册信息；
2. 在您使用本应用网络服务时，本应用自动接收并记录的您的浏览器和计算机上的信息；
3. 本应用通过合法途径从商业伙伴处取得的用户个人数据。

二、信息使用
1. 本应用不会向任何无关第三方提供、出售、出租、分享或交易您的个人信息；
2. 本应用亦不允许任何第三方以任何手段收集、编辑、出售或者无偿传播您的个人信息；
3. 为服务用户的目的，本应用可能通过使用您的个人信息，向您提供您感兴趣的信息。

三、信息披露
在如下情况下，本应用将依据您的个人意愿或法律的规定全部或部分的披露您的个人信息：
1. 经您事先同意，向第三方披露；
2. 根据法律的有关规定，或者行政或司法机构的要求，向第三方或者行政、司法机构披露；
3. 如您出现违反中国有关法律、法规或者本应用服务协议或相关规则的情况，需要向第三方披露。

四、信息存储和交换
本应用收集的有关您的信息和资料将保存在本应用及（或）其关联公司的服务器上。

五、Cookie的使用
本应用使用cookies，以便您能登录我们的服务。

六、信息安全
本应用帐号均有安全保护功能，请妥善保管您的用户名及密码信息。

七、本隐私政策的更改
1. 如果决定更改隐私政策，我们会在本政策中、本公司网站中以及我们认为适当的位置发布这些更改；
2. 本公司保留随时修改本政策的权利。

八、联系我们
如果您对本隐私政策有任何疑问、意见或建议，请通过以下方式与我们联系：
客服电话：400-888-8888
客服邮箱：service@petmall.com`
</script>

<style scoped>
	.agreement {
		min-height: 100vh;
		background-color: #f5f5f5;
		display: flex;
		flex-direction: column;
		box-sizing: border-box;
	}

	.header {
		background-color: white;
		padding: 30rpx;
		text-align: center;
		border-bottom: 1rpx solid #f0f0f0;
		position: sticky;
		top: 0;
		z-index: 10;
	}

	.title {
		font-size: 36rpx;
		font-weight: bold;
		color: #333;
	}

	.content {
		flex: 1;
		padding: 24rpx;  /* 减少内边距 */
		width: 100%;
		box-sizing: border-box;
	}

	.content-inner {
		background-color: white;
		border-radius: 16rpx;
		padding: 32rpx;
		width: 100%;
		box-sizing: border-box;
		/* 确保内容不溢出 */
		word-wrap: break-word;
		word-break: break-all;
	}

	.text {
		font-size: 28rpx;
		line-height: 1.8;
		color: #666;
		white-space: pre-line;
		word-wrap: break-word;
	}
</style>