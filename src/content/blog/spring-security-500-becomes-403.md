---
title: "DB が落ちるとログアウトされる原因は、Spring Security が 500 を 403 に変えていたことだった"
description: "個人開発のアプリで、DB の障害中にユーザーがログアウトされてしまう不具合がありました。Spring Security がエラー応答への内部転送まで止め、500 が 403 に化けていたのが原因です。直し方と、MockMvc では再現しないテストの書き方をまとめます。"
pubDate: 2026-12-28
tags: ["Spring Boot", "Spring Security", "React", "テスト"]
draft: true
---

個人開発の「[おんぷクイズ](https://bee2.dev/onpu/)」（React + Spring Boot）に、**サーバー側の調子が悪いだけで、ログイン中のユーザーがログアウトされてしまう**不具合がありました。

画面側を直して解決したつもりが、API 側にもう 1 つ原因が残っていた、という話です。

## 最初の原因：画面側がエラーを区別していなかった

おんぷクイズは、画面を開いたときに `/api/auth/me` を呼んで、保存してあるトークンが有効かを確かめます。以前は通信エラーかどうかをエラーの文面で見分けていましたが、文面はブラウザごとに違ううえ、サーバー側のエラーも認証切れと同じ扱いになっていました。

そこで、**トークンを消すのは、API が 400 / 401 / 403 を返したときだけ**に変えました。

```ts
const UNAUTHORIZED_STATUSES = [400, 401, 403];

try {
  const me = await fetchMe();
  return { kind: "ok", user: me };
} catch (e) {
  if (e instanceof ApiError && UNAUTHORIZED_STATUSES.includes(e.status)) {
    clearToken();
    return { kind: "unauthorized" };
  }
  return { kind: "unavailable" }; // 通信の失敗や 5xx ではトークンを残す
}
```

これで、サーバーが 500 を返してもログアウトされないはずでした。

## それでも DB を止めるとログアウトされる

その後、Spring Boot を 3.4 から 4.2 に上げるときの確認で、DB への接続を切って `/api/auth/me` を呼んでみました。返ってきたのは 500 ではなく **403** です。

画面側から見れば「トークンが無効」と同じなので、DB の障害だけでログアウトになります。

更新前の 3.4 でも、DB を止めてヘルスチェック用の `/api/health` を呼ぶと 403 でした。Spring Boot 4 で変わったのではなく、前からあった不具合です。

## 原因：エラー応答への転送が、認証で止められていた

コントローラーで処理されない例外が起きると、次のように進みます。

1. コントローラーから例外が飛ぶ
2. サーブレットコンテナ（Tomcat）が、エラー応答を作るために `/error` へ**内部で転送**する（ERROR ディスパッチ）
3. Spring Boot が `/error` で 500 の応答を作る

Spring Security 6 からは、認可のチェックがこの内部の転送にもかかります。私の設定は、許可した URL 以外はすべて認証が必要、というものでした。

```java
.authorizeHttpRequests(auth -> auth
    .requestMatchers("/api/auth/register", "/api/auth/login").permitAll()
    .requestMatchers(HttpMethod.GET, "/api/health").permitAll()
    .anyRequest().authenticated()
)
```

`/error` は許可した URL に入っていません。しかも、この API の JWT 認証フィルターは `OncePerRequestFilter` を継承していて、ERROR ディスパッチでは動きません。そのため、正しいトークンを送っていても、転送された先では未ログインの扱いになります。

結果として手順 2 の転送が拒否され、本来の 500 が 403 に置き換わっていました。

500 だけではありません。壊れた JSON（400）、存在しない URL（404）、許可していないメソッド（405）も、すべて 403 になっていました。

## 直し方：ERROR ディスパッチを許可する

エラー応答のための内部の転送を、認可の対象から外します。

```java
.authorizeHttpRequests(auth -> auth
    .dispatcherTypeMatchers(DispatcherType.ERROR).permitAll()
    .requestMatchers("/api/auth/register", "/api/auth/login").permitAll()
    .requestMatchers(HttpMethod.GET, "/api/health").permitAll()
    .anyRequest().authenticated()
)
```

`/error` を `permitAll()` に足す方法もありますが、ディスパッチの種類で指定すれば、許可するのはサーバー内部の転送だけです。外から `/error` を直接呼んでも、これまでどおり認証が必要です。

| 呼び出し | 修正前 | 修正後 |
|---|---|---|
| DB の障害中に `/api/auth/me` | 403 | 500 |
| 壊れた JSON でログイン | 403 | 400 |
| 存在しない URL（ログイン中） | 403 | 404 |
| 許可していないメソッド（ログイン中） | 403 | 405 |
| トークンが無い、または無効 | 403 | 403 |

エラーの本文に例外のメッセージが含まれないことも確認しました。Spring Boot の初期設定では、メッセージは応答に出ません。

## ヘルスチェックも 503 を返せていなかった

`/api/health` は、DB に届かなければ 503 を返すつもりで、次のように書いていました。

```java
} catch (DataAccessException e) { // org.springframework.dao
    return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).body(Map.of("status", "error"));
}
```

ところが、DB に**接続できない**ときに飛んでくるのは、jOOQ の `org.jooq.exception.DataAccessException` でした。名前は同じでも別のクラスなので、`catch` をすり抜けます。両方を拾うようにして、503 が返るようになりました。

```java
} catch (DataAccessException | org.jooq.exception.DataAccessException e) {
```

## テストは MockMvc では再現しない

この不具合には、普段の MockMvc のテストでは気づけません。**MockMvc はサーブレットコンテナを動かさないので、`/error` への転送が起きない**ためです。

そこで、実際にサーバーを立てて HTTP で呼ぶテストにしました。

```java
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class ServerErrorResponseTest {

    @Value("${local.server.port}")
    private int port;

    @Autowired
    private JwtService jwtService;

    @MockitoBean
    private AuthService authService;

    @Test
    void me_returns500WhenDatabaseFails() throws Exception {
        when(authService.getUser(anyLong())).thenThrow(new DataAccessException("secret-host:5432"));

        HttpResponse<String> res = get("/api/auth/me", jwtService.generateToken(1L, "taro"));

        assertThat(res.statusCode()).isEqualTo(500);
        assertThat(res.body()).doesNotContain("secret-host");
    }
}
```

`get` は、JDK の `HttpClient` で `http://localhost:{port}` を呼ぶだけの補助メソッドです。修正前のコードでは失敗し、修正後に通ることを確認しました。

最後に、ブラウザでログインした状態で PostgreSQL のコンテナを止め、次の 3 つを確かめました。

- エラーは表示されるが、ログアウトはされない
- `/api/health` が 503 を返す
- DB を戻すと、API を再起動しなくてもログイン状態に戻る

## まとめ

- Spring Security で `anyRequest().authenticated()` にしていると、エラー応答への転送まで止められ、500 や 404 が 403 に化けることがある
- `dispatcherTypeMatchers(DispatcherType.ERROR).permitAll()` で直せる
- MockMvc では再現しないので、`RANDOM_PORT` で実際にサーバーを立ててテストする
- 画面側だけ、API 側だけのテストでは見つからなかった。DB を実際に止めて、画面まで通して確かめるのが確実だった
