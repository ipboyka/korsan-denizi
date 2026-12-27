/* Herkese açık, hesapsız mesaj aktarıcıları (deneme ve küçük oyunlar için ücretsiz sunuluyorlar). Hepsi birden kullanılır; mesajlar şifreli gider.
   Üçüncüsü 443 kapısındadır (sıradan internet sitelerinin kapısı): öteki kapıları kapatan okul, yurt, iş yeri ağlarında da açılır. */
export default ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://mqtt.eclipseprojects.io:443/mqtt', 'wss://test.mosquitto.org:8081/mqtt'];
