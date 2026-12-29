import com.android.apksig.ApkSigner;
import com.android.apksig.ApkVerifier;
import com.android.apksig.KeyConfig;
import java.io.File;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.KeyStore;
import java.security.MessageDigest;
import java.security.PrivateKey;
import java.security.cert.X509Certificate;
import java.util.List;

/** Sign one dev APK, or independently verify a previously signed APK. */
class DevSign {
    public static void main(String[] args) throws Exception {
        if (args.length != 1 && args.length != 4) {
            throw new IllegalArgumentException("[keystore.p12 alias unsigned.apk] signed.apk");
        }
        File apk = new File(args[args.length - 1]);
        if (args.length == 4) {
            char[] password = System.getenv("ARCADE_KEY_PASS").toCharArray();
            KeyStore store = KeyStore.getInstance("PKCS12");
            try (var input = Files.newInputStream(Path.of(args[0]))) {
                store.load(input, password);
            }
            var key = (PrivateKey) store.getKey(args[1], password);
            var cert = (X509Certificate) store.getCertificate(args[1]);
            var signer = new ApkSigner.SignerConfig.Builder(args[1], new KeyConfig.Jca(key), List.of(cert)).build();
            new ApkSigner.Builder(List.of(signer))
                    .setInputApk(new File(args[2])).setOutputApk(apk)
                    .setAlignmentPreserved(false)
                    .setV1SigningEnabled(false).setV2SigningEnabled(true)
                    .setV3SigningEnabled(true).setV4SigningEnabled(false)
                    .build().sign();
        }
        var result = new ApkVerifier.Builder(apk).build().verify();
        if (!result.isVerified() || !result.isVerifiedUsingV2Scheme() || !result.isVerifiedUsingV3Scheme()) {
            throw new SecurityException("APK signature verification failed (v2 + v3 required) " + result.getAllErrors());
        }
        var cert = result.getSignerCertificates().get(0);
        byte[] digest = MessageDigest.getInstance("SHA-256").digest(cert.getEncoded());
        System.out.print("APK verified (v2, v3), signer SHA-256 ");
        for (byte b : digest) System.out.printf("%02x", b);
        System.out.println();
    }
}
